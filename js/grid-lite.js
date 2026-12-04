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
      var card = data && (data.card | 0);
      if (card < 1 || card > 3) card = 1;
      var reached = data && (data.reached | 0);
      if (reached < card) reached = card;
      if (reached > 3) reached = 3;
      return {
        opened: !!(data && data.opened),
        cells: cellsOf(data),
        card: card,
        reached: reached || (data && data.opened ? 1 : 0),
        downloaded: data && Array.isArray(data.downloaded) ? data.downloaded : [],
        installSeen: !!(data && data.installSeen),
        guideOpen: !!(data && data.guideOpen)
      };
    } catch (e) {
      return { opened: false, cells: [], card: 1, reached: 0, downloaded: [], installSeen: false, guideOpen: false };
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
    slot.style.height = Math.round(hero.offsetHeight * 0.7) + "px";
  }

  function markDownloaded() {
    document.querySelectorAll(".js-catalog").forEach(function (link) {
      if (state.downloaded.indexOf(link.getAttribute("download")) !== -1) {
        link.textContent = "Downloaded \u2713";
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
      if (n > state.reached) {
        step.hidden = true;
        continue;
      }
      step.hidden = false;
      var open = n === state.card;
      if (box) box.hidden = !open;
      if (tab) tab.hidden = open;
      if (open && freshBox && box) {
        box.classList.remove("is-fresh");
        if (!reduceMotion()) {
          void box.offsetWidth;
          box.classList.add("is-fresh");
        }
      }
    }
    if (isIos() && state.reached >= 2) state.installSeen = true;
    showShot(!!state.installSeen);
    showGuide(!!state.guideOpen && state.card === 3);
    if (startOver) startOver.hidden = !state.opened;
  }

  function showEnd(animate) {
    if (intro) intro.classList.add("is-gone");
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
  }

  function reset() {
    state = { opened: false, cells: [], card: 1, reached: 0, downloaded: [], installSeen: false, guideOpen: false };
    try { localStorage.removeItem(KEY); } catch (e) {}
    paint(state, null);
    if (intro) intro.classList.remove("is-gone");
    hero.classList.remove("is-shrunk", "no-anim");
    slot.classList.remove("no-anim");
    slot.style.height = "";
    panel.classList.remove("is-shown", "no-anim");
    panel.hidden = true;
    page.classList.remove("is-open");
    document.querySelectorAll(".js-catalog").forEach(function (link) {
      link.textContent = link.getAttribute("download").replace(".csv", "");
      link.classList.remove("is-done");
    });
    showShot(false);
    showGuide(false);
    renderSteps(false);
    if (startOver) startOver.hidden = true;
  }

  function isIos() {
    var ua = navigator.userAgent || "";
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  }

  function canWebInstall() {
    return typeof Navigator !== "undefined" &&
      (typeof Navigator.prototype.install === "function" || ("install" in navigator));
  }

  function openAppInstall() {
    window.open(APP + "?install", "_blank", "noopener");
  }

  function revealFallback() {
    var ios = document.getElementById("install-ios");
    var other = document.getElementById("install-fallback");
    var btn = document.getElementById("install-app");
    if (isIos()) {
      if (btn) btn.hidden = true;
      if (ios) ios.hidden = false;
      if (other) other.hidden = true;
    } else {
      if (btn) btn.hidden = true;
      if (other) other.hidden = false;
      openAppInstall();
    }
  }

  function onInstallClick(e) {
    e.preventDefault();
    state.installSeen = true;
    save(state);
    showShot(true);
    if (canWebInstall() && typeof navigator.install === "function") {
      try {
        var pending = navigator.install({ manifest: MANIFEST, manifestId: APP });
        if (pending && typeof pending.then === "function") {
          pending.then(function () {}, revealFallback);
        }
        return;
      } catch (err) {
        if (err && err.name === "TypeError") {
          try {
            var pending2 = navigator.install(APP, APP);
            if (pending2 && typeof pending2.then === "function") {
              pending2.then(function () {}, revealFallback);
            }
            return;
          } catch (err2) {}
        }
      }
    }
    revealFallback();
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
        link.textContent = "Downloaded \u2713";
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
      state = { opened: true, cells: pool.slice(0, 4), card: 1, reached: 1, downloaded: [], installSeen: false, guideOpen: false };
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
      var fresh = addUntil(state, 8);
      state.card = 2;
      state.reached = Math.max(state.reached || 1, 2);
      save(state);
      paint(state, fresh);
      renderSteps(true);
    });
  }

  document.querySelectorAll(".js-catalog").forEach(function (link) {
    link.addEventListener("click", function () {
      var file = link.getAttribute("download");
      if (state.downloaded.indexOf(file) < 0) state.downloaded.push(file);
      link.textContent = "Downloaded \u2713";
      link.classList.add("is-done");
      var fresh = addUntil(state, 12);
      state.card = 3;
      state.reached = 3;
      save(state);
      paint(state, fresh);
      renderSteps(true);
    });
  });

  var installBtn = document.getElementById("install-app");
  if (installBtn) installBtn.addEventListener("click", onInstallClick);

  if (isIos()) {
    var ios = document.getElementById("install-ios");
    if (installBtn) installBtn.hidden = true;
    if (ios) ios.hidden = false;
  }

  document.querySelectorAll(".step-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var step = tab.closest(".phase");
      var n = step ? (step.getAttribute("data-step") | 0) : 0;
      if (!n || n > state.reached) return;
      state.card = n;
      save(state);
      renderSteps(true);
    });
  });

  var guideBtn = document.getElementById("open-guide");
  if (guideBtn) {
    guideBtn.addEventListener("click", function () {
      state.guideOpen = true;
      save(state);
      showGuide(true);
    });
  }

  function showGuide(on) {
    var box = document.getElementById("guide-box");
    if (box) box.hidden = !on;
  }

  var startOver = document.getElementById("start-over");
  if (startOver) {
    startOver.addEventListener("click", function () {
      state = { opened: false, cells: [], card: 1, reached: 0, downloaded: [], installSeen: false, guideOpen: false };
      try { localStorage.removeItem(KEY); } catch (e) {}
      paint(state, null);
      if (intro) intro.classList.remove("is-gone");
      hero.classList.remove("is-shrunk", "no-anim");
      slot.classList.remove("no-anim");
      slot.style.height = "";
      panel.classList.remove("is-shown", "no-anim");
      panel.hidden = true;
      page.classList.remove("is-open");
      document.querySelectorAll(".js-catalog").forEach(function (link) {
        link.textContent = link.getAttribute("download").replace(".csv", "");
        link.classList.remove("is-done");
      });
      var ios = document.getElementById("install-ios");
      var fallback = document.getElementById("install-fallback");
      if (!isIos()) {
        if (installBtn) installBtn.hidden = false;
        if (ios) ios.hidden = true;
      }
      if (fallback) fallback.hidden = true;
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
