/* activities/exploring.js - hidden sparkles and quest ostraka on the hub map. */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  // Exploring: sparkles (hidden drachma) and, during the potter's quest, painted ostraka on the hub map.
  // Spot names come from data/exploring.js; positions below are 1600x900 hub scene coordinates.
  var FIND_POS = { bush: [50, 690], column: [1170, 300], barrel: [1000, 640], rock: [520, 860], flowers: [930, 440] };
  var OSTRAKA_POS = { temple: [660, 380], cart: [150, 600], grove: [110, 470], coins: [690, 520], stall: [560, 760], tents: [1420, 640], well: [1050, 520], steps: [960, 360] };

  function sparkleSvg() {
    return '<svg viewBox="0 0 40 40"><path d="M20 2 L24 15 L38 20 L24 25 L20 38 L16 25 L2 20 L16 15 Z" fill="#fff3a0" stroke="#1d1712" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="20" r="4" fill="#fff"/></svg>';
  }
  function ostrakonSvg() {
    return '<svg viewBox="0 0 44 36"><path d="M6 22 Q4 8 18 5 Q34 2 40 14 Q42 28 28 32 Q12 34 6 22Z" fill="#d98a52" stroke="#1d1712" stroke-width="3"/><path d="M14 18 Q22 12 30 18 M16 24 Q22 20 28 24" stroke="#6b3a1c" stroke-width="2.5" fill="none"/></svg>';
  }

  function refreshFinds(stage, app) {
    var finds = stage.querySelector("#hub-finds");
    if (!finds) return;
    var ex = GS.exploreStatus();
    var html = "";
    ex.findSpots.forEach(function (sp) {
      if (ex.findsTaken.indexOf(sp) >= 0) return;
      html += '<button class="sparkle find" data-find="' + sp + '" data-sx="' + FIND_POS[sp][0] + '" data-sy="' + FIND_POS[sp][1] + '" aria-label="Hidden drachma" title="Something glints here...">' + sparkleSvg() + '</button>';
    });
    if (ex.ostrakaActive) {
      ex.ostrakaSpots.forEach(function (sp) {
        if (ex.ostrakaFound.indexOf(sp) >= 0) return;
        html += '<button class="sparkle ostrakon" data-ostrakon="' + sp + '" data-sx="' + OSTRAKA_POS[sp][0] + '" data-sy="' + OSTRAKA_POS[sp][1] + '" aria-label="Painted ostrakon" title="A painted ostrakon">' + ostrakonSvg() + '</button>';
      });
    }
    finds.innerHTML = html;
    finds.querySelectorAll("[data-find]").forEach(function (b) {
      b.onclick = function () {
        var r = GS.findHidden(b.dataset.find);
        if (r.ok) { app.sfx("coin"); app.toast("You found <b>" + r.reward + "</b> hidden drachma!", "good"); }
      };
    });
    finds.querySelectorAll("[data-ostrakon]").forEach(function (b) {
      b.onclick = function () {
        var r = GS.findOstrakon(b.dataset.ostrakon);
        if (r.ok) { app.sfx("coin"); var q = GS.questStatus(); app.toast("Found a painted ostrakon! (" + Math.min(q.def.target, r.count) + "/" + q.def.target + ") +10 drachma", "good"); }
      };
    });
  }

  P.registerHubLayer(refreshFinds);
})();
