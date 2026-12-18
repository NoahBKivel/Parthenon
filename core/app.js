/* =====================================================================
 * core/app.js - the app shell: top bar, navigation, modals, toasts, sound,
 * and the shared UI helpers every screen receives as `app`.
 * Screens, games and activities are NOT here; they register themselves with
 * Parthenon (core/registry.js). Loaded after every module and before core/boot.js.
 * Talks to the economy only via GameState (core/state.js).
 * ===================================================================== */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  var stage = document.getElementById("stage");
  var modalRoot = document.getElementById("modal-root");
  var toastRoot = document.getElementById("toasts");
  var cleanup = null;
  var current = "hub";
  var soundOn = true;
  try { soundOn = localStorage.getItem("parthenon.sound") !== "off"; } catch (e) {}

  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // ------------------------------------------------------------ sound
  var actx = null;
  function tone(freq, dur, type, vol, delay) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var t = actx.currentTime + (delay || 0);
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function sfx(kind, n) {
    switch (kind) {
      case "click": tone(520, 0.06, "square", 0.05); break;
      case "drop": tone(330, 0.12, "triangle", 0.1); break;
      case "peg": tone(700 + (n || 0) * 45, 0.07, "triangle", 0.08); break;
      case "win": tone(660, 0.12, "sine", 0.12); tone(880, 0.18, "sine", 0.12, 0.1); break;
      case "bigwin": [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.2, "square", 0.07, i * 0.09); }); break;
      case "lose": tone(220, 0.2, "sawtooth", 0.05); break;
      case "bad": tone(160, 0.15, "square", 0.06); break;
      case "coin": tone(1200, 0.08, "sine", 0.1); tone(1600, 0.12, "sine", 0.08, 0.06); break;
      case "flip": tone(440, 0.05, "triangle", 0.07); break;
    }
  }

  // ------------------------------------------------------------ toasts
  function toast(text, kind, ms) {
    var el = document.createElement("div");
    el.className = "toast " + (kind || "");
    el.innerHTML = text;
    toastRoot.appendChild(el);
    while (toastRoot.children.length > 4) toastRoot.firstElementChild.remove();
    setTimeout(function () { el.style.opacity = "0"; el.style.transition = "opacity .4s"; setTimeout(function () { el.remove(); }, 400); }, ms || 3200);
  }
  function levelUpNotice() {
    var s = GS.getState();
    toast('<span class="levelup">Level up! You are now level ' + s.player.level + ' (VIP ' + GS.vipLevel() + ')</span>', "good", 4000);
    sfx("bigwin");
  }

  // ------------------------------------------------------------ top bar
  document.querySelector(".coin-slot").innerHTML = Art.coin();
  function refreshTop() {
    var s = GS.getState();
    document.querySelectorAll("[data-balance]").forEach(function (el) { el.textContent = fmt(s.player.drachma); });
    document.querySelector("[data-level]").textContent = s.player.level;
    var need = GS.xpForLevel(s.player.level);
    document.querySelector("[data-xpbar]").style.width = Math.round(100 * s.player.xp / need) + "%";
    document.querySelectorAll(".navbtn").forEach(function (b) { b.classList.toggle("active", b.dataset.nav === current); });
    var sb = document.getElementById("sound-btn");
    sb.innerHTML = soundOn ? "&#128266;" : "&#128263;";
  }
  GS.subscribe(function () { refreshTop(); if (screens[current] && screens[current].onStateChange) screens[current].onStateChange(stage, api); });

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-nav]");
    if (b) { sfx("click"); go(b.dataset.nav); }
  });
  document.getElementById("sound-btn").onclick = function () {
    soundOn = !soundOn;
    try { localStorage.setItem("parthenon.sound", soundOn ? "on" : "off"); } catch (e) {}
    refreshTop(); sfx("click");
  };

  // ------------------------------------------------------------ modals
  function openModal(title, bodyHtml, opts) {
    opts = opts || {};
    closeModal();
    var wrap = document.createElement("div");
    wrap.className = "modal-backdrop";
    wrap.innerHTML = '<div class="modal' + (opts.wide ? " wide" : "") + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="modal-head"><h2>' + title + '</h2><button class="close" aria-label="Close">&#10005;</button></div>' +
      '<div class="modal-body">' + bodyHtml + '</div></div>';
    wrap.addEventListener("mousedown", function (e) { if (e.target === wrap) closeModal(); });
    wrap.querySelector(".close").onclick = function () { closeModal(); };
    modalRoot.appendChild(wrap);
    return wrap.querySelector(".modal");
  }
  function closeModal() {
    if (modalCleanup) { try { modalCleanup(); } catch (e) {} modalCleanup = null; }
    modalRoot.innerHTML = "";
  }
  var modalCleanup = null;
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

  // ------------------------------------------------------------ navigation
  // Screens come from Parthenon.registerScreen / registerGame. An activity id
  // opens the hub and then that activity (used by the "Quests" nav button).
  function rerender(name) {
    var s = screens[name];
    if (s) { if (cleanup) { cleanup(); cleanup = null; } cleanup = s.render(stage, api) || null; }
  }
  function go(name) {
    closeModal();
    if (cleanup) { cleanup(); cleanup = null; }
    current = name;
    stage.scrollTop = 0;
    var act = null;
    if (screens[name]) {
      cleanup = screens[name].render(stage, api) || null;
    } else if (P.activities[name]) {
      act = P.activities[name];
      current = "hub";
      cleanup = screens.hub.render(stage, api) || null;
    } else {
      current = "hub";
      cleanup = screens.hub.render(stage, api) || null;
    }
    refreshTop();
    try { history.replaceState(null, "", "#" + current); } catch (e) {}
    if (act) act.open(api);
  }

  var screens = P.screens;
  // Shared UI helpers handed to every screen, game and activity as `app`.
  var api = {
    go: go, toast: toast, sfx: sfx, levelUpNotice: levelUpNotice, openModal: openModal, closeModal: closeModal,
    fmt: fmt, esc: esc,
    // open a registered activity (popup) by id
    openActivity: function (id) { var a = P.activities[id]; if (a) a.open(api); },
    // re-draw the screen that is currently open
    refresh: function () { rerender(current); },
    current: function () { return current; },
    // used by a modal's cleanup (e.g. the Lyre stops its animation when closed)
    setModalCleanup: function (fn) { modalCleanup = fn; },
    modalRoot: modalRoot
  };
  window.ParthenonApp = api;

})();
