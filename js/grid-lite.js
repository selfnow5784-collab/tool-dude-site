/* Home: download opens a 3-box setup flow and lights the progress grid. */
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
      return {
        opened: !!(data && data.opened),
        step: Math.min(3, Math.max(1, +(data && data.step) || 1)),
        catalogDownloaded: !!(data && data.catalogDownloaded),
        cells: cellsOf(data)
      };
    } catch (e) {
      return { opened: false, step: 1, catalogDownloaded: false, cells: [] };
    }
  }

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        opened: state.opened,
        step: state.step,
        catalogDownloaded: state.catalogDownloaded,
        cells: state.cells
      }));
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
    state = { opened: false, step: 1, catalogDownloaded: false, cells: [] };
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

  function setStep(step) {
    state.step = step;
    save(state);
    render();
  }

  function lightRandom(count) {
    var available = [];
    for (var i = 0; i < 12; i++) {
      if (state.cells.indexOf(i) === -1) available.push(i);
    }
    var pool = shuffle(available);
    var fresh = pool.slice(0, count);
    state.cells = state.cells.concat(fresh);
    return fresh;
  }

  function catalogMarkup() {
    var catalogs = [
      { name: "Plumbing", file: "plumbing.csv", icon: "P" },
      { name: "HVAC", file: "hvac.csv", icon: "H" },
      { name: "Electrical", file: "electrical.csv", icon: "E" },
      { name: "HVAC Maker Parts", file: "hvac-makers.csv", icon: "H+" },
      { name: "Plumbing — Moen", file: "plumbing-moen.csv", icon: "M" },
      { name: "Plumbing — NIBCO", file: "plumbing-nibco.csv", icon: "N" },
      { name: "Electrical Maker Parts", file: "electrical-makers.csv", icon: "E+" }
    ];

    return '<div class="setup-catalog-grid">' + catalogs.map(function (catalog) {
      return '<article class="setup-catalog" data-catalog="' + catalog.file + '">' +
        '<span class="setup-catalog-icon" aria-hidden="true">' + catalog.icon + '</span>' +
        '<div class="setup-catalog-copy"><strong>[' + catalog.name + ' placeholder]</strong>' +
        '<span>[trade text placeholder]</span></div>' +
        '<a class="btn btn-ghost setup-catalog-download" href="catalogs/' + catalog.file + '" download="' + catalog.file + '">Download CSV</a>' +
        '</article>';
    }).join("") + '</div>';
  }

  function render() {
    var stepOne = '';
    stepOne += '<div class="setup-step ' + (state.step === 1 ? 'is-active' : '') + '" data-step="1">';
    stepOne += '<h2><span class="setup-number">1</span>[Download the app placeholder]</h2>';
    stepOne += '<p>[Install text placeholder]</p>';
    stepOne += '<div class="actions"><a class="btn btn-primary" href="https://selfnow5784-collab.github.io/tool-dude/?install">Install Tool Dude</a></div>';
    stepOne += '<button type="button" class="btn btn-ghost setup-next" data-next="2">Next</button>';
    stepOne += '</div>';

    var stepTwo = '';
    stepTwo += '<div class="setup-step ' + (state.step === 2 ? 'is-active' : '') + '" data-step="2">';
    stepTwo += '<h2><span class="setup-number">2</span>[Get a data set placeholder]</h2>';
    stepTwo += '<p>[Open the app / it is empty placeholder]</p>';
    stepTwo += '<p class="setup-catalog-note">[CSV files and why Tool Dude is free — placeholder]</p>';
    stepTwo += catalogMarkup();
    stepTwo += '<button type="button" class="btn btn-ghost setup-next" data-next="3"' + (state.catalogDownloaded ? '' : ' hidden') + '>Next</button>';
    stepTwo += '</div>';

    var stepThree = '';
    stepThree += '<div class="setup-step ' + (state.step === 3 ? 'is-active' : '') + '" data-step="3">';
    stepThree += '<h2><span class="setup-number">3</span>[Import it placeholder]</h2>';
    stepThree += '<p>[Import steps placeholder]</p>';
    stepThree += '<a class="btn btn-primary" href="guide.html">Open user guide</a>';
    stepThree += '</div>';

    panel.innerHTML = stepOne + stepTwo + stepThree;

    panel.querySelectorAll(".setup-next").forEach(function (button) {
      button.addEventListener("click", function () { setStep(+button.getAttribute("data-next")); });
    });

    panel.querySelectorAll(".setup-catalog-download").forEach(function (link) {
      link.addEventListener("click", function () {
        state.catalogDownloaded = true;
        var fresh = lightRandom(state.cells.length ? 2 : 4);
        save(state);
        paint(state, fresh);
        var next = panel.querySelector('[data-step="2"] .setup-next');
        if (next) next.hidden = false;
      });
    });
  }

  if (state.opened) {
    paint(state, null);
    showEnd(false);
    render();
  }

  var downloadBtn = document.getElementById("download-lite");
  if (downloadBtn) {
    downloadBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (state.opened) {
        render();
        return;
      }
      var pool = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
      state.opened = true;
      state.step = 1;
      state.cells = pool.slice(0, 4);
      save(state);
      paint(state, state.cells);
      render();
      if (reduceMotion()) showEnd(false);
      else window.setTimeout(function () { showEnd(true); }, 380);
    });
  }

  if (startOver) startOver.addEventListener("click", reset);

  window.addEventListener("resize", function () {
    if (state.opened) fitSlot();
  });
})();
