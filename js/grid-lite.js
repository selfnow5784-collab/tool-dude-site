/* Home: Download lights 4 cells, then shrinks the hero and reveals the panel. */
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

  function cellsOf(data) {
    if (!data || typeof data !== "object") return [];
    var list = Array.isArray(data.cells) ? data.cells : [];
    return list.filter(function (n) { return n >= 0 && n < 12; });
  }

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || "null");
      return { opened: !!(data && data.opened), cells: cellsOf(data) };
    } catch (e) {
      return { opened: false, cells: [] };
    }
  }

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ opened: state.opened, cells: state.cells }));
    } catch (e) {}
  }

  function paint(state, fresh) {
    document.querySelectorAll(".grid-lite").forEach(function (host) {
      host.querySelectorAll(".grid-cell").forEach(function (el) {
        var i = +el.getAttribute("data-i");
        var on = state.cells.indexOf(i) !== -1;
        var isNew = fresh && fresh.indexOf(i) !== -1 && !reduceMotion();
        if (!on) {
          el.classList.remove("lit", "no-fade");
          el.style.transitionDelay = "";
          return;
        }
        if (isNew) {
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

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = list[i];
      list[i] = list[j];
      list[j] = t;
    }
    return list;
  }

  document.querySelectorAll(".grid-lite").forEach(build);

  if (!document.getElementById("hero")) {
    paint(load(), null);
    return;
  }

  var state = load();
  var hero = document.getElementById("hero");
  var slot = document.getElementById("hero-slot");
  var panel = document.getElementById("setup-panel");
  var startOver = document.getElementById("start-over");
  var page = document.getElementById("content");

  function fitSlot() {
    slot.style.height = Math.round(hero.offsetHeight * 0.7) + "px";
  }

  function showEnd(animate) {
    page.classList.add("is-open");
    if (!animate || reduceMotion()) {
      slot.classList.add("no-anim");
      hero.classList.add("no-anim", "is-shrunk");
      panel.classList.add("no-anim", "is-shown");
      panel.hidden = false;
      fitSlot();
    } else {
      var full = hero.offsetHeight;
      slot.style.height = full + "px";
      slot.getBoundingClientRect();
      window.requestAnimationFrame(function () {
        hero.classList.add("is-shrunk");
        slot.style.height = Math.round(full * 0.7) + "px";
        panel.hidden = false;
        panel.getBoundingClientRect();
        window.requestAnimationFrame(function () { panel.classList.add("is-shown"); });
      });
    }
    if (startOver) startOver.hidden = false;
  }

  function reset() {
    state = { opened: false, cells: [] };
    try { localStorage.removeItem(KEY); } catch (e) {}
    paint(state, null);
    hero.classList.remove("is-shrunk", "no-anim");
    slot.classList.remove("no-anim");
    slot.style.height = "";
    panel.classList.remove("is-shown", "no-anim");
    panel.hidden = true;
    page.classList.remove("is-open");
    if (startOver) startOver.hidden = true;
  }

  if (state.opened) {
    paint(state, null);
    showEnd(false);
  }

  var downloadBtn = document.getElementById("download-lite");
  if (downloadBtn) {
    downloadBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (state.opened) return;
      var pool = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
      state = { opened: true, cells: pool.slice(0, 4) };
      save(state);
      paint(state, state.cells);
      if (reduceMotion()) showEnd(false);
      else window.setTimeout(function () { showEnd(true); }, 380);
    });
  }

  if (startOver) startOver.addEventListener("click", reset);

  window.addEventListener("resize", function () {
    if (state.opened) fitSlot();
  });
})();
