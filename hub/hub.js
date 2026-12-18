/* hub/hub.js - the Agora hub screen: the map, its clickable hotspots and hub layers.
   Hotspots and layers are registered by the modules they belong to, so adding a
   game, screen or activity never means editing this file. The map drawing is hub/scene.js. */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  function renderHub(stage) {
    stage.innerHTML = '<div class="hub" id="hub">' + window.Hub.scene() +
      '<div class="hub-title">Welcome to the Agora of the Parthenon</div>' +
      '<div id="hub-hotspots"></div><div id="hub-finds"></div>' +
      '<div class="quest-tracker" id="quest-tracker"></div>' +
      '<div class="hub-hint"><b>Tip:</b> Click places on the map. Look for sparkles to find hidden drachma, and check the Daily Gift every day.</div>' +
      '</div>';
    var hs = stage.querySelector("#hub-hotspots");
    P.hotspots().forEach(function (h) {
      var b = document.createElement("button");
      b.className = "hotspot"; b.dataset.hotspot = h.id; b.dataset.sx = h.x; b.dataset.sy = h.y; b.dataset.sw = h.w; b.dataset.sh = h.h;
      b.setAttribute("aria-label", h.label);
      b.innerHTML = '<span class="hs-label">' + h.label + '</span>';
      b.onclick = function () {
        app.sfx("click");
        if (h.onClick) h.onClick(app);
        else if (P.activities[h.opens]) P.activities[h.opens].open(app);
        else app.go(h.opens);
      };
      hs.appendChild(b);
    });
    // extra decor: oracle stones and lyre drawn as small props
    var svg = stage.querySelector("#hub-svg");
    var decor = document.createElementNS("http://www.w3.org/2000/svg", "g");
    decor.innerHTML =
      '<g transform="translate(140 760) scale(.8)"><ellipse cx="0" cy="10" rx="70" ry="16" fill="#cdbf9f" stroke="#1d1712" stroke-width="3"/>' +
      [-36, 0, 36].map(function (x, i) { return '<rect x="' + (x - 13) + '" y="' + (-50 + (i === 1 ? -14 : 0)) + '" width="26" height="' + (60 + (i === 1 ? 14 : 0)) + '" rx="4" fill="#d9d3c5" stroke="#1d1712" stroke-width="3"/>'; }).join("") +
      '<text x="0" y="46" text-anchor="middle" font-family="Lilita One, sans-serif" font-size="20" fill="#3b2a1a" stroke="#efe3c4" stroke-width="5" paint-order="stroke">ORACLE STONES</text></g>' +
      '<g transform="translate(330 470)"><path d="M-30 30 Q-40 -10 -20 -30 M30 30 Q40 -10 20 -30" stroke="#c8952e" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<path d="M-30 30 Q0 46 30 30" stroke="#c8952e" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<path d="M-30 28 L-20 -26 M-15 34 L-10 -28 M0 36 L0 -28 M15 34 L10 -28 M30 28 L20 -26" stroke="#f7f1df" stroke-width="2.5"/>' +
      '<text x="0" y="66" text-anchor="middle" font-family="Lilita One, sans-serif" font-size="20" fill="#3b2a1a" stroke="#efe3c4" stroke-width="5" paint-order="stroke">LYRE OF APOLLO</text></g>';
    svg.appendChild(decor);
    layoutHub();
    refreshHubOverlay(stage);
  }

  function sceneTransform(stage) {
    var hub = stage.querySelector("#hub");
    if (!hub) return null;
    var w = hub.clientWidth, h = hub.clientHeight;
    var scale = Math.min(w / 1600, h / 900);
    return { scale: scale, ox: (w - 1600 * scale) / 2, oy: (h - 900 * scale) / 2 };
  }
  function place(el, t, x, y, w, h) {
    el.style.left = (t.ox + x * t.scale) + "px";
    el.style.top = (t.oy + y * t.scale) + "px";
    if (w) { el.style.width = (w * t.scale) + "px"; el.style.height = (h * t.scale) + "px"; }
    else { el.style.width = Math.max(26, 36 * t.scale) + "px"; el.style.height = Math.max(26, 36 * t.scale) + "px"; }
  }
  function layoutHub() {
    var stage = document.getElementById("stage");
    var t = sceneTransform(stage); if (!t) return;
    stage.querySelectorAll(".hotspot").forEach(function (el) { place(el, t, +el.dataset.sx, +el.dataset.sy, +el.dataset.sw, +el.dataset.sh); });
    stage.querySelectorAll(".sparkle").forEach(function (el) { place(el, t, +el.dataset.sx, +el.dataset.sy); });
  }
  window.addEventListener("resize", layoutHub);

  // Hub layers (hidden finds, quest tracker, ...) register with Parthenon.registerHubLayer.
  function refreshHubOverlay(stage) {
    if (!stage.querySelector("#hub-finds")) return;
    P.hubLayers.forEach(function (fn) { fn(stage, app); });
    layoutHub();
  }

  var app = window.ParthenonApp; // set by core/app.js, which loads before boot; used only on clicks

  P.registerScreen({
    id: "hub",
    name: "Agora",
    nav: { label: "Agora", order: 1 },
    render: function (stage) { app = window.ParthenonApp; renderHub(stage); },
    onStateChange: function (stage) { refreshHubOverlay(stage); }
  });
})();
