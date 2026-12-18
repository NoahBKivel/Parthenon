/* core/boot.js - starts the app after every module has registered itself.
   Must be the LAST script in index.html. */
(function () {
  "use strict";
  var GS = window.GameState, P = window.Parthenon, api = window.ParthenonApp;
  var stage = document.getElementById("stage"), modalRoot = document.getElementById("modal-root");

  // Top-bar buttons from registrations
  var nav = document.querySelector(".topnav");
  nav.innerHTML = P.navItems().map(function (d) { return '<button class="navbtn" data-nav="' + api.esc(d.id) + '">' + api.esc(d.nav.label) + '</button>'; }).join("");

  // ------------------------------------------------------------ background simulation + events
  setInterval(function () {
    P.backgroundTasks.forEach(function (fn) { fn(); });
    GS.takeEvents().forEach(function (e) { api.toast(api.esc(e.text), e.kind === "sale" ? "sale" : ""); if (e.kind === "sale") api.sfx("coin"); });
    P.screenList.forEach(function (s) {
      if (s.onBackgroundTick && api.current() === s.id && !modalRoot.children.length) {
        // refresh view only if the user isn't typing a price
        var ae = document.activeElement;
        if (!(ae && (ae.tagName === "INPUT" || ae.tagName === "SELECT") && stage.contains(ae))) s.onBackgroundTick(stage, api);
      }
    });
  }, 20000);
  P.backgroundTasks.forEach(function (fn) { fn(); });

  // ------------------------------------------------------------ boot
  var initial = (location.hash || "").replace("#", "");
  api.go(P.screens[initial] ? initial : "hub");
  if (!GS.storageAvailable()) api.toast("Saving is unavailable in this browser mode; progress lasts for this session only.", "bad", 6000);
})();
