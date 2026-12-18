/* activities/oracle-stones.js - Oracle Stones, a memory matching puzzle (side activity). */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  var SYMBOLS = [
    { n: "Owl", c: "#b98b55" }, { n: "Bolt", c: "#f0c23a" }, { n: "Olive", c: "#6f9a3a" }, { n: "Amphora", c: "#c9743c" },
    { n: "Lyre", c: "#c8952e" }, { n: "Column", c: "#cfc7b6" }, { n: "Coin", c: "#c9d0d8" }, { n: "Helmet", c: "#c58a3a" }
  ];
  function symbolSvg(i) {
    var s = 'stroke="#1d1712" stroke-width="3" stroke-linejoin="round"';
    var c = SYMBOLS[i].c;
    var inner = [
      '<circle cx="20" cy="22" r="14" fill="' + c + '" ' + s + '/><circle cx="15" cy="19" r="4" fill="#fff" ' + s + '/><circle cx="25" cy="19" r="4" fill="#fff" ' + s + '/><path d="M18 25 L22 25 L20 29Z" fill="#e0a020"/>',
      '<path d="M24 3 L10 22 L19 22 L15 37 L31 16 L21 16 Z" fill="' + c + '" ' + s + '/>',
      '<path d="M12 30 Q6 14 24 8 Q36 20 26 32 Q18 36 12 30Z" fill="' + c + '" ' + s + '/><path d="M24 8 Q28 2 34 4" stroke="#6b4326" stroke-width="3" fill="none"/>',
      '<path d="M13 8 L27 8 L25 14 Q33 22 28 34 L12 34 Q7 22 15 14 Z" fill="' + c + '" ' + s + '/><path d="M13 8 Q6 8 10 16 M27 8 Q34 8 30 16" fill="none" ' + s + '/>',
      '<path d="M8 32 Q4 14 12 6 M32 32 Q36 14 28 6 M8 32 Q20 40 32 32" stroke="' + c + '" stroke-width="5" fill="none"/><path d="M15 30 L14 10 M20 32 L20 9 M25 30 L26 10" stroke="#f7f1df" stroke-width="2"/>',
      '<rect x="8" y="5" width="24" height="5" fill="' + c + '" ' + s + '/><rect x="12" y="10" width="16" height="22" fill="' + c + '" ' + s + '/><rect x="8" y="32" width="24" height="5" fill="' + c + '" ' + s + '/>',
      '<circle cx="20" cy="20" r="15" fill="' + c + '" ' + s + '/><circle cx="20" cy="20" r="9" fill="none" stroke="#8e99a6" stroke-width="2"/>',
      '<path d="M8 30 Q6 10 20 8 Q34 10 32 30 L26 30 L26 20 L14 20 L14 30Z" fill="' + c + '" ' + s + '/><path d="M10 10 Q20 -4 30 10" stroke="#c8322c" stroke-width="5" fill="none"/>'
    ][i];
    return '<svg viewBox="0 0 40 40" width="52" height="52">' + inner + '</svg>';
  }
  function openMemory(app) {
    var st = GS.sideStatus();
    if (st.memoryLeft <= 0) { app.openModal("ORACLE STONES", '<div class="center"><p>The Oracle is resting. You have played all 3 games today. Come back tomorrow!</p></div>'); return; }
    var start = GS.startSideGame("memory");
    var deck = [];
    for (var i = 0; i < 8; i++) { deck.push(i, i); }
    for (var k = deck.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = deck[k]; deck[k] = deck[j]; deck[j] = t; }
    var m = app.openModal("ORACLE STONES",
      '<div class="center"><p>Match all 8 pairs of symbols. Fewer moves means more drachma. Games left today after this one: ' + start.left + '</p>' +
      '<div>Moves: <b id="mem-moves">0</b> &middot; Pairs: <b id="mem-pairs">0</b>/8</div>' +
      '<div class="memory-grid">' + deck.map(function (v, idx) { return '<button class="mcard" data-idx="' + idx + '" data-v="' + v + '" aria-label="Stone"><span class="back">?</span><span class="face">' + symbolSvg(v) + '</span></button>'; }).join("") + '</div>' +
      '<div id="mem-result"></div></div>');
    var first = null, lock = false, moves = 0, pairs = 0;
    m.querySelectorAll(".mcard").forEach(function (card) {
      card.onclick = function () {
        if (lock || card.classList.contains("up") || card.classList.contains("matched")) return;
        app.sfx("flip");
        card.classList.add("up");
        if (!first) { first = card; return; }
        moves++;
        m.querySelector("#mem-moves").textContent = moves;
        if (first.dataset.v === card.dataset.v) {
          first.classList.add("matched"); card.classList.add("matched"); first = null; pairs++;
          m.querySelector("#mem-pairs").textContent = pairs;
          app.sfx("peg", pairs);
          if (pairs === 8) {
            var r = GS.finishMemory(moves, 0);
            app.sfx("win");
            m.querySelector("#mem-result").innerHTML = '<div class="reward-pop">+' + r.reward + '</div><p>The Oracle rewards your memory!</p>' + (GS.sideStatus().memoryLeft > 0 ? '<button class="btn primary" id="mem-again">Play again</button>' : "");
            var again = m.querySelector("#mem-again"); if (again) again.onclick = function () { openMemory(app); };
            if (r.levelUps) app.levelUpNotice();
          }
        } else {
          lock = true;
          var a = first, b = card; first = null;
          setTimeout(function () { a.classList.remove("up"); b.classList.remove("up"); lock = false; }, 750);
        }
      };
    });
  }

  P.registerActivity({ id: "memory", name: "Oracle Stones", open: openMemory });
  P.registerHotspot({ id: "oracle", label: "Oracle Stones (memory)", x: 140, y: 750, w: 160, h: 150, opens: "memory", order: 9 });
})();
