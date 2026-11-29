/* Lights random openings in the home grid, then shows the same cells on Downloads. */
(function () {
  "use strict";
  var KEY = "td-lit-cells";
  /* left, width / top, height as % of the icon, inset slightly inside each opening */
  var COLS = [[15.23, 19.73], [40.63, 19.73], [66.21, 19.53]];
  var ROWS = [[13.48, 14.06], [32.03, 14.26], [50.98, 13.67], [68.95, 13.87]];

  function rect(index) {
    var col = index % 3;
    var row = (index / 3) | 0;
    var c = COLS[col];
    var r = ROWS[row];
    var ix = c[1] * 0.1;
    var iy = r[1] * 0.1;
    return { l: c[0] + ix, t: r[0] + iy, w: c[1] - ix * 2, h: r[1] - iy * 2 };
  }

  function build(host) {
    var box = host.querySelector(".grid-cells");
    if (!box || box.childElementCount) return box;
    var html = "";
    for (var i = 0; i < 12; i++) {
      var p = rect(i);
      html += '<span class="grid-cell" data-i="' + i + '" style="left:' + p.l.toFixed(2) +
        "%;top:" + p.t.toFixed(2) + "%;width:" + p.w.toFixed(2) + "%;height:" + p.h.toFixed(2) + '%"></span>';
    }
    box.innerHTML = html;
    return box;
  }

  function read() {
    try {
      var raw = sessionStorage.getItem(KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      return list.filter(function (n) { return n >= 0 && n < 12; });
    } catch (e) {
      return [];
    }
  }

  function light(box, indexes) {
    indexes.forEach(function (i) {
      var el = box.querySelector('[data-i="' + i + '"]');
      if (el) el.classList.add("lit");
    });
  }

  function pick() {
    var ids = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (var i = ids.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var swap = ids[i];
      ids[i] = ids[j];
      ids[j] = swap;
    }
    var n = 4 + Math.floor(Math.random() * 4);
    return ids.slice(0, n);
  }

  document.querySelectorAll(".grid-lite").forEach(function (host) {
    var box = build(host);
    if (host.getAttribute("data-grid") === "static") light(box, read());
  });

  var btn = document.getElementById("download-lite");
  var hero = document.querySelector('.grid-lite[data-grid="hero"]');
  if (!btn || !hero) return;
  var box = hero.querySelector(".grid-cells");

  btn.addEventListener("click", function (e) {
    if (btn.dataset.going) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    btn.dataset.going = "1";
    var cells = pick();
    try { sessionStorage.setItem(KEY, JSON.stringify(cells)); } catch (err) {}
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cells.forEach(function (index, order) {
      var el = box.querySelector('[data-i="' + index + '"]');
      if (!el) return;
      if (!reduce) el.style.transitionDelay = (order * 80) + "ms";
      el.classList.add("lit");
    });
    window.setTimeout(function () {
      window.location.href = btn.getAttribute("href");
    }, reduce ? 180 : 700);
  });
})();
