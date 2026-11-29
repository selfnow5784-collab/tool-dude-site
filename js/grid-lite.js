/* Home setup progress: the 12-cell grid fills in as the steps advance. */
(function () {
  "use strict";
  var KEY = "td-setup";
  var COLS = [[15.23, 19.73], [40.63, 19.73], [66.21, 19.53]];
  var ROWS = [[13.48, 14.06], [32.03, 14.26], [50.98, 13.67], [68.95, 13.87]];

  function reduceMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function rect(index) {
    var c = COLS[index % 3];
    var r = ROWS[(index / 3) | 0];
    var ix = c[1] * 0.1;
    var iy = r[1] * 0.1;
    return { l: c[0] + ix, t: r[0] + iy, w: c[1] - ix * 2, h: r[1] - iy * 2 };
  }

  function build(host) {
    var box = host.querySelector(".grid-cells");
    if (!box || box.childElementCount) return;
    var html = "";
    for (var i = 0; i < 12; i++) {
      var p = rect(i);
      html += '<span class="grid-cell" data-i="' + i + '" style="left:' + p.l.toFixed(2) +
        "%;top:" + p.t.toFixed(2) + "%;width:" + p.w.toFixed(2) + "%;height:" + p.h.toFixed(2) + '%"></span>';
    }
    box.innerHTML = html;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (!data || typeof data !== "object") return { step: 0, cells: [] };
      var step = data.step | 0;
      if (step < 0 || step > 3) step = 0;
      var cells = Array.isArray(data.cells) ? data.cells.filter(function (n) { return n >= 0 && n < 12; }) : [];
      return { step: step, cells: cells };
    } catch (e) {
      return { step: 0, cells: [] };
    }
  }

  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify({ step: state.step, cells: state.cells })); } catch (e) {}
  }

  function installed() {
    try {
      var v = localStorage.getItem("td-installed");
      return v === "1" || v === "true";
    } catch (e) {
      return false;
    }
  }

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = list[i];
      list[i] = list[j];
      list[j] = t;
    }
    return list;
  }

  function paint(state, fresh) {
    var reduce = reduceMotion() || !fresh;
    document.querySelectorAll(".grid-lite").forEach(function (host) {
      host.querySelectorAll(".grid-cell").forEach(function (el) {
        var i = +el.getAttribute("data-i");
        var on = state.cells.indexOf(i) !== -1;
        if (!on) {
          el.classList.remove("lit");
          el.classList.remove("no-fade");
          el.style.transitionDelay = "";
          return;
        }
        var isNew = fresh && fresh.indexOf(i) !== -1;
        if (isNew && !reduce) {
          el.classList.remove("no-fade");
          el.style.transitionDelay = (fresh.indexOf(i) * 80) + "ms";
          el.classList.add("lit");
        } else {
          el.classList.add("no-fade");
          el.style.transitionDelay = "";
          el.classList.add("lit");
        }
      });
    });
  }

  function openStep(n) {
    var el = document.getElementById("setup-" + n);
    if (el) el.classList.add("open");
    var over = document.getElementById("start-over");
    if (over) over.hidden = false;
  }

  function scrollToStep(n) {
    var el = document.getElementById("setup-" + n);
    if (!el) return;
    window.setTimeout(function () {
      el.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
    }, reduceMotion() ? 0 : 340);
  }

  document.querySelectorAll(".grid-lite").forEach(build);

  /* Downloads page: show whatever the home setup has already lit. */
  if (!document.getElementById("setup")) {
    paint(load(), null);
    return;
  }

  var state = load();

  function addCells(n) {
    var pool = [];
    for (var i = 0; i < 12; i++) if (state.cells.indexOf(i) < 0) pool.push(i);
    shuffle(pool);
    var fresh = pool.slice(0, n);
    state.cells = state.cells.concat(fresh);
    return fresh;
  }

  function advance(step) {
    if (state.step >= step) {
      for (var s = 1; s <= state.step && s <= 3; s++) openStep(s);
      scrollToStep(state.step);
      return;
    }
    var need = step === 3 ? (12 - state.cells.length) : Math.max(0, step * 4 - state.cells.length);
    var fresh = need ? addCells(need) : [];
    state.step = step;
    save(state);
    paint(state, fresh);
    for (var i = 1; i <= step; i++) openStep(i);
    scrollToStep(step);
  }

  function maybeInstalled() {
    if (state.step === 1 && installed()) advance(2);
  }

  paint(state, null);
  for (var s = 1; s <= state.step && s <= 3; s++) openStep(s);
  var startOver = document.getElementById("start-over");
  if (startOver) startOver.hidden = state.step < 1;

  var downloadBtn = document.getElementById("download-lite");
  if (downloadBtn) {
    downloadBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (state.step < 1) advance(1);
      else scrollToStep(state.step);
    });
  }

  var installedBtn = document.getElementById("installed-btn");
  if (installedBtn) {
    installedBtn.addEventListener("click", function () {
      if (state.step < 1) return;
      if (state.step < 2) advance(2);
      else scrollToStep(state.step);
    });
  }

  document.querySelectorAll(".js-catalog").forEach(function (link) {
    link.addEventListener("click", function () {
      if (state.step < 2) return;
      if (state.step < 3) advance(3);
    });
  });

  document.querySelectorAll(".setup-faq details").forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      document.querySelectorAll(".setup-faq details").forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  if (startOver) {
    startOver.addEventListener("click", function () {
      state = { step: 0, cells: [] };
      try { localStorage.removeItem(KEY); } catch (e) {}
      paint(state, null);
      document.querySelectorAll(".setup-step").forEach(function (el) { el.classList.remove("open"); });
      startOver.hidden = true;
      window.scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") maybeInstalled();
  });
  window.addEventListener("focus", maybeInstalled);
  window.addEventListener("storage", function (e) {
    if (e.key === "td-installed") maybeInstalled();
  });
  maybeInstalled();

  var hero = document.querySelector(".hero");
  if (hero && "IntersectionObserver" in window) {
    var watcher = new IntersectionObserver(function (entries) {
      document.body.classList.toggle("is-progress", !entries[0].isIntersecting);
    }, { threshold: 0 });
    watcher.observe(hero);
  }
})();
