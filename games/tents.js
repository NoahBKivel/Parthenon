/* games/tents.js - the Gambling Tents lobby and the coming-soon cards.
   Each casino game lives in its own folder, e.g. games/plinko/. */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  // The Gambling Tents lobby. Cards come from registrations:
  //   Parthenon.registerGame({ ..., tents: { order, featured, description, art } })
  //   Parthenon.registerComingSoon({ id, name, order, art })
  function renderTents(stage) {
    var featured = P.games().filter(function (g) { return g.tents.featured; });
    var others = P.games().filter(function (g) { return !g.tents.featured; });
    stage.innerHTML = '<div class="screen"><div class="screen-head"><button class="btn back" data-nav="hub">&#9664; Agora</button><h2 class="title-banner">GAMBLING TENTS</h2><div class="balance-pill">' + Art.coin() + '<span data-balance></span></div></div>' +
      '<div class="game-grid">' +
      featured.map(function (g) {
        return '<div class="game-card featured"><div class="ribbon">FEATURED</div><div class="art">' + (g.tents.art ? g.tents.art() : "") + '</div><h3>' + app.esc(g.name) + '</h3><p>' + (g.tents.description || "") + '</p><button class="btn primary" data-nav="' + app.esc(g.id) + '">PLAY ' + app.esc(g.name.toUpperCase()) + '</button></div>';
      }).join("") +
      others.map(function (g) {
        return '<div class="game-card"><div class="art">' + (g.tents.art ? g.tents.art() : "") + '</div><h3>' + app.esc(g.name) + '</h3><p>' + (g.tents.description || "") + '</p><button class="btn primary" data-nav="' + app.esc(g.id) + '">PLAY</button></div>';
      }).join("") +
      P.comingSoon().map(function (g) { return '<div class="game-card coming"><div class="soon">COMING SOON</div><div class="art">' + (g.art ? g.art() : "") + '</div><h3>' + app.esc(g.name) + '</h3><p>Coming soon to the tents.</p><button class="btn" disabled>COMING SOON</button></div>'; }).join("") +
      '</div><p class="center fineprint" style="margin-top:18px">All games use fake in-game drachma only. No real money.</p></div>';
  }
  var app = null;

  // Card art for the games that are not built yet.
  function miniWheel() {
    var cols = ["#f1cc3f", "#d8567f", "#c9a063", "#e9c24a", "#d8567f", "#b98b55", "#f1cc3f", "#d8567f"], p = "";
    for (var i = 0; i < 8; i++) { var a0 = (i * 45 - 90) * Math.PI / 180, a1 = ((i + 1) * 45 - 90) * Math.PI / 180; p += '<path d="M55 58 L' + (55 + Math.cos(a0) * 44).toFixed(1) + ' ' + (58 + Math.sin(a0) * 44).toFixed(1) + ' A44 44 0 0 1 ' + (55 + Math.cos(a1) * 44).toFixed(1) + ' ' + (58 + Math.sin(a1) * 44).toFixed(1) + ' Z" fill="' + cols[i] + '" stroke="#1d1712" stroke-width="2"/>'; }
    return '<svg viewBox="0 0 110 110"><circle cx="55" cy="58" r="50" fill="#8a5a2b" stroke="#1d1712" stroke-width="4"/>' + p + '<circle cx="55" cy="58" r="7" fill="#e0ad2e" stroke="#1d1712" stroke-width="3"/><path d="M55 4 L47 -4 L63 -4 Z" fill="#e0ad2e"/></svg>';
  }
  function miniSlots() {
    return '<svg viewBox="0 0 120 100"><rect x="8" y="8" width="104" height="84" rx="10" fill="#c8352f" stroke="#1d1712" stroke-width="4"/>' +
      [0, 1, 2].map(function (i) { return '<rect x="' + (18 + i * 30) + '" y="24" width="24" height="50" rx="3" fill="#fff8e8" stroke="#1d1712" stroke-width="3"/><text x="' + (30 + i * 30) + '" y="58" text-anchor="middle" font-family="Lilita One" font-size="26" fill="#d8413a">7</text>'; }).join("") +
      '<rect x="112" y="30" width="6" height="30" fill="#e0ad2e" stroke="#1d1712" stroke-width="2"/></svg>';
  }
  function miniCards() {
    return '<svg viewBox="0 0 120 100"><g transform="rotate(-12 50 50)"><rect x="22" y="14" width="46" height="66" rx="5" fill="#fff" stroke="#1d1712" stroke-width="3"/><text x="45" y="56" text-anchor="middle" font-family="Lilita One" font-size="28" fill="#1d1712">A</text></g>' +
      '<g transform="rotate(10 70 50)"><rect x="52" y="16" width="46" height="66" rx="5" fill="#fff" stroke="#1d1712" stroke-width="3"/><text x="75" y="58" text-anchor="middle" font-family="Lilita One" font-size="26" fill="#c8352f">K&#9829;</text></g></svg>';
  }
  function miniDice() {
    function die(x, y, rot, pips) { return '<g transform="rotate(' + rot + ' ' + (x + 24) + ' ' + (y + 24) + ')"><rect x="' + x + '" y="' + y + '" width="48" height="48" rx="9" fill="#fff8e8" stroke="#1d1712" stroke-width="3.5"/>' + pips.map(function (p) { return '<circle cx="' + (x + p[0]) + '" cy="' + (y + p[1]) + '" r="4.5" fill="#1d1712"/>'; }).join("") + '</g>'; }
    return '<svg viewBox="0 0 120 100">' + die(14, 30, -10, [[14, 14], [34, 14], [24, 24], [14, 34], [34, 34]]) + die(60, 22, 12, [[14, 14], [34, 34], [24, 24]]) + '</svg>';
  }
  function miniPoker() {
    return '<svg viewBox="0 0 120 100"><ellipse cx="60" cy="56" rx="52" ry="34" fill="#2f7d4a" stroke="#1d1712" stroke-width="4"/><ellipse cx="60" cy="56" rx="42" ry="25" fill="none" stroke="#c9a063" stroke-width="3"/>' +
      [30, 50, 70].map(function (x, i) { return '<circle cx="' + x + '" cy="' + (80 - i * 2) + '" r="9" fill="' + ["#d8413a", "#3b6fc4", "#2b2b2f"][i] + '" stroke="#1d1712" stroke-width="3"/>'; }).join("") + '</svg>';
  }

  P.registerComingSoon({ id: "wheel", name: "Prize Wheel", order: 1, art: miniWheel });
  P.registerComingSoon({ id: "slots", name: "Slots", order: 2, art: miniSlots });
  P.registerComingSoon({ id: "blackjack", name: "Blackjack", order: 3, art: miniCards });
  P.registerComingSoon({ id: "dice", name: "Dice (Craps)", order: 4, art: miniDice });
  P.registerComingSoon({ id: "poker", name: "Poker", order: 5, art: miniPoker });

  P.registerScreen({
    id: "tents",
    name: "Gambling Tents",
    nav: { label: "Gambling Tents", order: 3 },
    render: function (stage, a) { app = a; renderTents(stage); }
  });
  P.registerHotspot({ id: "tents", label: "Gambling Tents", x: 1290, y: 710, w: 320, h: 250, opens: "tents", order: 6 });
  // The Prize Wheel on the map is not built yet: show the coming-soon popup.
  P.registerHotspot({ id: "wheel", label: "Prize Wheel (coming soon)", x: 1090, y: 770, w: 120, h: 160, order: 8,
    onClick: function (app) {
      app.openModal("PRIZE WHEEL", '<div class="center"><p style="font-size:20px">The Prize Wheel is coming soon to the Gambling Tents.</p><p>Meanwhile, try <b>Plinko</b>, the featured game!</p><button class="btn primary" id="go-plinko">Play Plinko</button></div>').querySelector("#go-plinko").onclick = function () { app.go("plinko"); };
    } });
})();
