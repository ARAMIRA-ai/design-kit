(function () {
  var KEY = "aramira-design-kit-tokens";

  function readStore() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); }
    catch (err) { return {}; }
  }

  function apply(tokens) {
    var root = document.documentElement;
    Object.keys(tokens).forEach(function (name) {
      if (tokens[name]) root.style.setProperty(name, tokens[name]);
    });
  }

  function clean(tokens) {
    var next = {};
    Object.keys(tokens || {}).forEach(function (name) {
      if (tokens[name]) next[name] = tokens[name];
    });
    return next;
  }

  apply(clean(readStore()));

  window.DesignKit = {
    key: KEY,
    read: readStore,
    apply: apply,
    save: function (tokens) {
      var next = clean(tokens);
      localStorage.setItem(KEY, JSON.stringify(next));
      apply(next);
    },
    clear: function () {
      localStorage.removeItem(KEY);
      location.reload();
    }
  };
})();
