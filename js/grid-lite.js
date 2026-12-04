/* Home setup: Get Started shrinks the hero and walks through three steps. */
(function () {
  "use strict";
  var KEY = "td-setup";
  var APP = "https://selfnow5784-collab.github.io/tool-dude/";
  var MANIFEST = APP + "manifest.json";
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
      var card = data && data.card != null ? (data.card | 0) : 0;
      if (card < 0 || card > 3) card = 0;
      var reached = data && (data.reached | 0);
      if (reached > 3) reached = 3;
      var done = [];
      if (data && Array.isArray(data.done)) {
        data.done.forEach(function (n) { if (n >= 1 && n <= 3 && done.indexOf(n) < 0) done.push(n); });
      } else if (data) {
        if (reached >= 2 || card > 1) done.push(1);
        if ((Array.isArray(data.downloaded) && data.downloaded.length) || reached >= 3) done.push(2);
      }
      if (data && data.opened) reached = 3;
      return {
        opened: !!(data && data.opened),
        cells: cellsOf(data),
        card: card,
        reached: reached || 0,
        downloaded: data && Array.isArray(data.downloaded) ? data.downloaded : [],
        installSeen: !!(data && data.installSeen),
        guideOpen: !!(data && data.guideOpen),
        done: done
      };
    } catch (e) {
      return { opened: false, cells: [], card: 0, reached: 0, downloaded: [], installSeen: false, guideOpen: false, done: [] };
    }
  }

  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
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

  function addUntil(state, target) {
    var need = target - state.cells.length;
    if (need <= 0) return [];
    var pool = [];
    for (var i = 0; i < 12; i++) if (state.cells.indexOf(i) < 0) pool.push(i);
    shuffle(pool);
    var fresh = pool.slice(0, need);
    state.cells = state.cells.concat(fresh);
    return fresh;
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
  var intro = document.getElementById("hero-intro");
  var startOver = document.getElementById("start-over");
  var page = document.getElementById("content");
  var shot = document.getElementById("install-shot");
  var guide = document.getElementById("guide-box");

  function fitSlot() {
    if (slot) slot.style.height = "";
  }

  function lightTarget(done) {
    if (done.indexOf(2) !== -1) return 12;
    if (done.indexOf(1) !== -1 || done.indexOf(3) !== -1) return 8;
    return 4;
  }

  function markDone(n) {
    if (state.done.indexOf(n) < 0) state.done.push(n);
    return addUntil(state, lightTarget(state.done));
  }

  function markDownloaded() {
    document.querySelectorAll(".js-catalog").forEach(function (link) {
      if (state.downloaded.indexOf(link.getAttribute("download")) !== -1) {
        link.classList.add("is-done");
      }
    });
  }

  function showShot(on) {
    if (shot) shot.hidden = !on;
  }

  function showGuide(on) {
    if (guide) guide.hidden = !on;
  }

  function renderSteps(freshBox) {
    for (var n = 1; n <= 3; n++) {
      var step = document.getElementById("step-" + n);
      if (!step) continue;
      var box = step.querySelector(".step-box");
      var tab = step.querySelector(".step-tab");
      step.hidden = false;
      var open = !!(state.opened && state.card === n);
      var done = state.done.indexOf(n) !== -1 && !open;
      step.classList.toggle("is-open", open);
      step.classList.toggle("is-done", done);
      if (box) box.hidden = !open;
      if (tab) tab.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && freshBox && box) {
        box.classList.remove("is-fresh");
        if (!reduceMotion()) {
          void box.offsetWidth;
          box.classList.add("is-fresh");
        }
      }
    }
    showShot(!!state.installSeen);
    showGuide(!!state.guideOpen && state.card === 3);
    if (startOver) startOver.hidden = !state.opened;
  }

  function showEnd(animate) {
    if (intro) intro.classList.add("is-gone");
    page.classList.add("is-open");
    slot.style.height = "";
    panel.hidden = false;
    hero.classList.add("is-shrunk");
    if (!animate || reduceMotion()) {
      slot.classList.add("no-anim", "is-pinned");
      hero.classList.add("no-anim");
      panel.classList.add("no-anim", "is-shown");
    } else {
      slot.classList.remove("no-anim");
      slot.classList.add("is-pinned");
      window.requestAnimationFrame(function () { panel.classList.add("is-shown"); });
    }
  }

  function reset() {
    state = { opened: false, cells: [], card: 0, reached: 0, downloaded: [], installSeen: false, guideOpen: false, done: [] };
    try { localStorage.removeItem(KEY); } catch (e) {}
    paint(state, null);
    if (intro) intro.classList.remove("is-gone");
    hero.classList.remove("is-shrunk", "no-anim");
    slot.classList.remove("no-anim", "is-pinned");
    slot.style.height = "";
    panel.classList.remove("is-shown", "no-anim");
    panel.hidden = true;
    page.classList.remove("is-open");
    document.querySelectorAll(".js-catalog").forEach(function (link) {
      link.classList.remove("is-done");
    });
    showShot(false);
    showGuide(false);
    renderSteps(false);
    if (startOver) startOver.hidden = true;
  }

  var INSTALL_URL = APP + "?install";

  function desktopChromeOrEdge() {
    var ua = navigator.userAgent || "";
    if (/Android|iPhone|iPad|iPod|Mobile|SamsungBrowser|Firefox/i.test(ua)) return false;
    if (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) return false;
    if (/Edg\//.test(ua)) return true;
    return /Chrome\//.test(ua) && !/OPR\//.test(ua);
  }

  function goToAppInstall() {
    window.location.assign(INSTALL_URL);
  }

  function onInstallClick(e) {
    e.preventDefault();
    state.installSeen = true;
    state.card = 2;
    if ((state.reached || 0) < 2) state.reached = 2;
    save(state);
    showShot(true);
    if (desktopChromeOrEdge() && typeof navigator.install === "function") {
      try {
        var pending = navigator.install({ manifest: MANIFEST, manifestId: APP });
        if (pending && typeof pending.then === "function") {
          pending.then(function () {}, goToAppInstall);
        }
        return;
      } catch (err) {
        if (err && err.name === "TypeError") {
          try {
            var pending2 = navigator.install(APP, APP);
            if (pending2 && typeof pending2.then === "function") {
              pending2.then(function () {}, goToAppInstall);
            }
            return;
          } catch (err2) {}
        }
      }
    }
    goToAppInstall();
  }

  if (state.opened) {
    paint(state, null);
    showEnd(false);
    renderSteps(false);
    markReady();
  }

  function markReady() {
    document.querySelectorAll(".js-catalog").forEach(function (link) {
      if (state.downloaded.indexOf(link.getAttribute("download")) !== -1) {
        link.classList.add("is-done");
      }
    });
  }

  var downloadBtn = document.getElementById("download-lite");
  if (downloadBtn) {
    downloadBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (state.opened) return;
      var pool = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
      state = { opened: true, cells: pool.slice(0, 4), card: 0, reached: 3, downloaded: [], installSeen: false, guideOpen: false, done: [] };
      save(state);
      paint(state, state.cells);
      if (intro) intro.classList.add("is-gone");
      renderSteps(true);
      if (reduceMotion()) showEnd(false);
      else window.setTimeout(function () { showEnd(true); }, 200);
    });
  }

  var next = document.getElementById("next-setup");
  if (next) {
    next.addEventListener("click", function () {
      if (!state.opened) return;
      var fresh = markDone(1);
      state.card = 2;
      state.reached = 3;
      save(state);
      paint(state, fresh);
      renderSteps(true);
    });
  }

  document.querySelectorAll(".js-catalog").forEach(function (link) {
    link.addEventListener("click", function () {
      var file = link.getAttribute("download");
      if (state.downloaded.indexOf(file) < 0) state.downloaded.push(file);
      link.classList.add("is-done");
      var fresh = markDone(2);
      state.reached = 3;
      save(state);
      paint(state, fresh);
      renderSteps(false);
    });
  });

  var installBtn = document.getElementById("install-app");
  if (installBtn) installBtn.addEventListener("click", onInstallClick);

  document.querySelectorAll(".step-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var step = tab.closest(".phase");
      var n = step ? (step.getAttribute("data-step") | 0) : 0;
      if (!state.opened || !n) return;
      state.card = state.card === n ? 0 : n;
      save(state);
      renderSteps(true);
    });
  });

  var guideBtn = document.getElementById("open-guide");
  if (guideBtn) {
    guideBtn.addEventListener("click", function () {
      state.guideOpen = true;
      var fresh = markDone(3);
      save(state);
      paint(state, fresh);
      showGuide(true);
      renderSteps(false);
    });
  }

  function showGuide(on) {
    var box = document.getElementById("guide-box");
    if (box) box.hidden = !on;
  }

  var startOver = document.getElementById("start-over");
  if (startOver) {
    startOver.addEventListener("click", function () {
      state = { opened: false, cells: [], card: 0, reached: 0, downloaded: [], installSeen: false, guideOpen: false, done: [] };
      try { localStorage.removeItem(KEY); } catch (e) {}
      paint(state, null);
      if (intro) intro.classList.remove("is-gone");
      hero.classList.remove("is-shrunk", "no-anim");
      slot.classList.remove("no-anim", "is-pinned");
      slot.style.height = "";
      panel.classList.remove("is-shown", "no-anim");
      panel.hidden = true;
      page.classList.remove("is-open");
      document.querySelectorAll(".js-catalog").forEach(function (link) {
        link.classList.remove("is-done");
      });
      showShot(false);
      showGuide(false);
      renderSteps(false);
      startOver.hidden = true;
    });
  }

  function showShot(on) {
    if (shot) shot.hidden = !on;
  }

  window.addEventListener("resize", function () {
    if (state.opened) fitSlot();
  });
})();
