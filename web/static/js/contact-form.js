/* The demo / contact form: a proof of work, then a JSON POST.

   Before it may send, the browser must find a nonce whose SHA-256 hash starts
   with `difficulty` zero bits (hashcash). That costs the browser ~2^difficulty
   hashes and the server exactly one to check, so a script cannot fire
   submissions for free, while verifying them stays cheap:

     1. GET  /sendmail/prelude  -> {"timestamp": "...", "token": "...", "difficulty": 17}
        (fetched as soon as the visitor first touches the form, so the search
        is usually finished while they are still typing; "difficulty" is
        optional, the default is data-difficulty on the form)
     2. find nonce: SHA-256("<timestamp>:<token>:<nonce>") has >= difficulty
        leading zero bits (nonce = 0, 1, 2, ... in decimal)
     3. POST /sendmail/contact  <- the form fields as JSON + timestamp, token, nonce

   The token is single-use: after any POST, successful or not, the next send
   starts from a fresh prelude. A prelude older than MAX_AGE is fetched again.
   Backend contract and checks: "The form" in README.md.

   Uses the browser's own crypto.subtle, which exists only on HTTPS (and
   localhost). Without JavaScript the form stays inert: its submit button is
   disabled in the markup, and a <noscript> note offers the e-mail address.

   TEMPORARY SWITCH: data-pow="off" on the form skips all of the above — no
   prelude, no proof of work — and sends the fields as JSON with a plain
   PUT /sendmail/web (data-endpoint-simple). Set in templates/partials/form.html. */
(function () {
  "use strict";

  var form = document.getElementById("demo-form");
  if (!form) return;
  var button = document.getElementById("demo-submit");
  var error = document.getElementById("demo-error");
  var thanks = document.getElementById("demo-thanks");

  var SIMPLE = form.getAttribute("data-pow") === "off";
  var SIMPLE_ENDPOINT = form.getAttribute("data-endpoint-simple") || "/sendmail/web";

  var subtle = window.crypto && window.crypto.subtle;
  if (!window.fetch || !window.Promise || (!SIMPLE && (!subtle || !window.TextEncoder))) {
    error.hidden = false;   // cannot send from this browser: offer the e-mail
    return;
  }

  var PRELUDE = form.getAttribute("data-prelude") || "/sendmail/prelude";
  var ENDPOINT = form.getAttribute("data-endpoint") || "/sendmail/contact";
  var DIFFICULTY = parseInt(form.getAttribute("data-difficulty"), 10) || 17;
  var MAX_AGE = 10 * 60 * 1000;   // re-fetch a prelude older than 10 minutes
  var BATCH = 512;                // hashes in flight at once
  var MAX_NONCE = 0x7fffffff;

  /* -- the proof of work ------------------------------------------------- */

  var encoder = SIMPLE ? null : new TextEncoder();

  function zeroBits(buf) {
    var b = new Uint8Array(buf), n = 0;
    for (var i = 0; i < b.length; i++) {
      if (b[i] === 0) { n += 8; continue; }
      return n + Math.clz32(b[i]) - 24;
    }
    return n;
  }

  function search(prefix, bits) {
    var base = 0;
    function round() {
      if (base > MAX_NONCE) return Promise.reject(new Error("pow: no nonce found"));
      var jobs = [];
      for (var i = 0; i < BATCH; i++)
        jobs.push(subtle.digest("SHA-256", encoder.encode(prefix + (base + i))));
      return Promise.all(jobs).then(function (hashes) {
        for (var i = 0; i < hashes.length; i++)
          if (zeroBits(hashes[i]) >= bits) return base + i;
        base += BATCH;
        return round();
      });
    }
    return round();
  }

  function getJSON(url) {
    return fetch(url, {
      method: "GET", credentials: "same-origin", cache: "no-store",
      headers: { "Accept": "application/json" }
    }).then(function (r) {
      if (!r.ok) throw new Error("prelude: HTTP " + r.status);
      return r.json();
    });
  }

  var work = null;   // {at: ms, promise: Promise<{timestamp, token, nonce}>}

  function solve() {
    var p = getJSON(PRELUDE).then(function (pre) {
      if (!pre || typeof pre.timestamp !== "string" || typeof pre.token !== "string")
        throw new Error("prelude: unexpected response");
      var bits = parseInt(pre.difficulty, 10) || DIFFICULTY;
      return search(pre.timestamp + ":" + pre.token + ":", bits).then(function (nonce) {
        return { timestamp: pre.timestamp, token: pre.token, nonce: String(nonce) };
      });
    });
    var entry = { at: Date.now(), promise: p };
    work = entry;
    // A failed warm-up is simply forgotten; the submit starts a new one.
    p.catch(function () { if (work === entry) work = null; });
    return p;
  }

  function proof() {
    if (!work || Date.now() - work.at > MAX_AGE) return solve();
    return work.promise;
  }

  // Warm up on the first interaction, not on page load: a visitor who never
  // touches the form costs neither side anything.
  if (!SIMPLE) form.addEventListener("focusin", function warm() {
    form.removeEventListener("focusin", warm);
    proof();
  });

  /* -- sending ----------------------------------------------------------- */

  function value(name) {
    var el = form.elements[name];
    return el ? String(el.value).trim() : "";
  }

  function payload(p) {
    var body = {
      site: form.getAttribute("data-site") || "",
      lang: value("lang"),
      page: location.pathname,
      name: value("name"),
      email: value("email"),
      company: value("company"),
      interest: value("interest"),
      message: value("message"),
      website: value("website")      // the honeypot — must arrive empty
    };
    if (p) { body.timestamp = p.timestamp; body.token = p.token; body.nonce = p.nonce; }
    return body;
  }

  function send(method, url, body) {
    return fetch(url, {
      method: method, credentials: "same-origin",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body)
    });
  }

  function busy(on) {
    button.disabled = on;
    button.classList.toggle("is-busy", on);
    button.setAttribute("aria-busy", on ? "true" : "false");
  }

  function done() {
    var block = thanks.content.firstElementChild.cloneNode(true);
    block.setAttribute("tabindex", "-1");
    form.parentNode.replaceChild(block, form);
    block.focus({ preventScroll: true });
    block.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (button.disabled) return;
    error.hidden = true;
    busy(true);

    var sent = SIMPLE
      ? send("PUT", SIMPLE_ENDPOINT, payload(null))
      : proof().then(function (p) {
          work = null;   // single use, whatever happens next
          return send("POST", ENDPOINT, payload(p));
        });

    sent.then(function (r) {
      if (!r.ok) throw new Error("contact: HTTP " + r.status);
      done();
    }).catch(function (err) {
      work = null;
      if (window.console) console.warn("[contact-form]", err);
      error.hidden = false;
      busy(false);
    });
  });

  busy(false);   // the markup ships the button disabled for visitors without JS
})();
