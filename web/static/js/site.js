/* The only site-wide script. Everything here is progressive enhancement: the
   header, the navigation drawer and the language switcher all work with
   JavaScript disabled — this just files off the rough edges.

     1. the fixed bar dissolves into a dark hero while the page is at the top
     2. the page behind the open drawer stops scrolling
     3. Escape closes the drawer, as does following a link inside it
     4. the drawer never stays "open" after a resize back to the wide layout
   5. reveal on scroll  6. links that preselect the form's interest
   7. the interactive hero backdrop, where a page asks for one
   8. the lighthouse rook is sized to fit beside the hero copy  */
(function () {
  "use strict";

  /* 1 — transparent header over a hero ----------------------------------- */
  var header = document.querySelector(".site-header");
  if (header && document.querySelector(".hero")) {
    var ticking = false;
    var update = function () {
      header.classList.toggle("at-top", window.scrollY < 40);
      ticking = false;
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* 2-4 — the navigation drawer ------------------------------------------ */
  var toggle = document.getElementById("navtoggle");
  var nav = document.querySelector(".site-nav");
  if (!toggle || !nav) return;

  var root = document.documentElement;
  // Same number as the drawer's media query in site.css (max-width: 1180px).
  var wide = window.matchMedia("(min-width: 1181px)");

  function sync() {
    var open = toggle.checked && !wide.matches;
    // Locking <html> rather than <body> keeps the scroll position on iOS.
    root.classList.toggle("nav-open", open);
  }

  function close() {
    if (!toggle.checked) return;
    toggle.checked = false;
    sync();
  }

  toggle.addEventListener("change", sync);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && toggle.checked) {
      close();
      toggle.focus();
    }
  });

  // A same-page link (the drawer's "book a demo") would otherwise leave the
  // panel covering the section it just jumped to.
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) close();
  });

  // Resizing past the breakpoint reveals the full nav bar; the checkbox must
  // not stay checked underneath it.
  function onBreakpoint() { if (wide.matches) { close(); } else { sync(); } }
  if (wide.addEventListener) { wide.addEventListener("change", onBreakpoint); }
  else if (wide.addListener) { wide.addListener(onBreakpoint); }   /* Safari < 14 */

  sync();
})();

/* 5 — reveal on scroll ---------------------------------------------------
   Blocks rise a few pixels and fade in as they come into view. Everything
   about it is opt-in from here: the script picks the elements (no template
   changes) and adds `js-reveal` to <html>, which is the class that hides
   them in the first place. So with JavaScript off, with prefers-reduced-
   motion set, or on a browser without IntersectionObserver, the page simply
   renders — nothing is ever hidden by CSS alone.

   .tablewrap is deliberately not in the list: a transform on it would become
   the containing block for the matrix's sticky column heads and break them. */
(function () {
  "use strict";

  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var SELECTOR = [
    ".band__head",
    ".cards > *", ".grid > *", ".stack > *", ".steps > *", ".stats > *",
    ".split__intro", ".split__items > *",
    ".zigzag__item", ".timeline__item", ".faq__item", ".tablenotes",
    ".band--cta .panel", ".form"
  ].join(",");

  var nodes = document.querySelectorAll(SELECTOR);
  if (!nodes.length) return;

  document.documentElement.classList.add("js-reveal");

  var io = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].isIntersecting) {
        entries[i].target.classList.add("is-in");
        io.unobserve(entries[i].target);
      }
    }
  }, { rootMargin: "0px 0px -6% 0px" });

  for (var i = 0; i < nodes.length; i++) {
    nodes[i].setAttribute("data-reveal", "");
    io.observe(nodes[i]);
  }
})();

/* 6 — a link can choose the form's "I'm interested in" -------------------
   An action in the YAML may carry `interest: N`; the template renders it as
   data-interest="N" on the link. Following such a link to the demo form
   selects the Nth option ("Become a partner" -> Partnership). Without
   JavaScript the link still jumps to the form and the visitor picks it. */
(function () {
  "use strict";

  document.addEventListener("click", function (e) {
    var link = e.target.closest ? e.target.closest("a[data-interest]") : null;
    var select = document.getElementById("f-interest");
    if (!link || !select) return;
    var i = parseInt(link.getAttribute("data-interest"), 10) - 1;
    if (i >= 0 && i < select.options.length) select.selectedIndex = i;
  });
})();

/* 7 — interactive hero backdrop ------------------------------------------
   A hero (or a CTA panel) with `fx:` in its YAML (data-fx on the element; the
   effects are the PRESETS in static/js/hero-fx.js) gets an interactive backdrop — a WebGPU
   shader that reacts to the cursor. It is
   ~335 kB gzipped, so it is fetched only where it will be seen: a browser
   with WebGPU, no reduced-motion or Save-Data. Phones and tablets get it too
   (a finger drives it like the cursor); browsers without WebGPU keep the
   static hero and download nothing.

   It goes in as <script type="module">, not import(): a browser too old for
   modules skips the tag, where import() in this classic script would be a
   syntax error that takes the rest of the file down with it. */
(function () {
  "use strict";

  var hero = document.querySelector(".hero[data-fx], .panel[data-fx]");
  if (!hero || !navigator.gpu) return;
  var mq = function (q) { return window.matchMedia(q).matches; };
  if (mq("(prefers-reduced-motion: reduce)")) return;
  if (navigator.connection && navigator.connection.saveData) return;

  // Same cache-buster as this file, so a rebuild reaches the module too.
  var me = document.querySelector('script[src*="/static/js/site.js"]');
  var v = me ? (me.getAttribute("src").split("?")[1] || "") : "";
  var s = document.createElement("script");
  s.type = "module";
  s.src = "/static/js/hero-fx.js" + (v ? "?" + v : "");
  document.head.appendChild(s);
})();

/* 8 — the lighthouse rook fits beside the hero copy -------------------------
   On LogMan.io the hero art comes in two layers (theme-logman.css): the sea,
   scaled to the full width, and the rook with its lit window and cone of
   light (--rook-src, scripts/gen_art_home.py). Scaled with the sea, the rook
   would run under the headline and the lead on anything narrower than a wide
   desktop. Here it is sized on its own: as large as the composition allows at
   this width, but never closer than GAP to the leftmost line of the copy and
   never up under the header bar; its plinth stays on the sea's water line.
   Under MIN px tall it is not drawn at all (tablets, phones), and without
   JavaScript neither — the hero is then the sea alone.
   ROOK_LAYER must match what gen_art_home.py prints for art-logman-rook.svg. */
(function () {
  "use strict";

  var bg = document.querySelector(".hero .hero__bg");
  if (!bg || !window.getComputedStyle) return;
  if (!getComputedStyle(bg).getPropertyValue("--rook-src").trim()) return;
  var hero = bg.parentElement;
  var header = document.querySelector(".site-header");

  var L = { artW: 1440, bottom: 400, top: -150, water: 252.7, x: 40, rookW: 313.5, vbH: 550 };
  var GAP = 32, MIN = 150;
  var visH = L.water - L.top;                    // the rook above the water, frame units

  function copyLeft() {
    var left = Infinity;
    var els = hero.querySelectorAll("h1, p, .btn");
    for (var i = 0; i < els.length; i++) {
      if (bg.contains(els[i])) continue;
      var r = document.createRange();
      r.selectNodeContents(els[i]);
      var rects = r.getClientRects();
      for (var j = 0; j < rects.length; j++) if (rects[j].width > 1) left = Math.min(left, rects[j].left);
    }
    return left;
  }

  function fit() {
    var hb = bg.getBoundingClientRect();
    var s = hb.width / L.artW;                   // the sea's scale
    var waterPx = (L.bottom - L.water) * s;      // the water line above the hero's bottom edge
    var rookLeft = L.x * s;
    var headerH = header ? header.offsetHeight : 0;
    var h = Math.min(
      visH * s,                                                   // no larger than the composition
      (copyLeft() - hb.left - GAP - rookLeft) / L.rookW * visH,   // clear of the copy
      hb.height - waterPx - headerH - 24                          // under the header bar
    );
    if (!(h >= MIN)) { bg.style.removeProperty("--rook-on"); return; }
    var k = h / visH;                            // the rook layer's scale
    bg.style.setProperty("--rook-h", (L.vbH * k).toFixed(1) + "px");
    bg.style.setProperty("--rook-x", (rookLeft - L.x * k).toFixed(1) + "px");
    bg.style.setProperty("--rook-y", (waterPx - (L.bottom - L.water) * k).toFixed(1) + "px");
    bg.style.setProperty("--rook-on", "var(--rook-src)");
  }

  var queued = false;
  var later = function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; fit(); });
  };
  fit();
  window.addEventListener("resize", later);
  window.addEventListener("load", later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
})();
