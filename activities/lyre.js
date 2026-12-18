/* activities/lyre.js - Lyre of Apollo, a timing game (side activity). */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  function openLyre(app) {
    var modalRoot = app.modalRoot;
    var st = GS.sideStatus();
    if (st.lyreLeft <= 0) { app.openModal("LYRE OF APOLLO", '<div class="center"><p>Your fingers are tired. You have played all 3 rounds today. Come back tomorrow!</p></div>'); return; }
    var start = GS.startSideGame("lyre");
    var NOTES = 8;
    var m = app.openModal("LYRE OF APOLLO",
      '<div class="center"><p>Pluck the string when the marker crosses the golden center. 8 notes per round. Rounds left today after this one: ' + start.left + '</p>' +
      '<div class="lyre-track" id="lyre-track"><div class="lyre-zone" style="left:35%;width:30%"></div><div class="lyre-perfect" style="left:46%;width:8%"></div><div class="lyre-marker" id="lyre-marker" style="left:0%"></div></div>' +
      '<div class="lyre-notes" id="lyre-notes">' + new Array(NOTES + 1).join('<span class="note"></span>') + '</div>' +
      '<p id="lyre-msg">Note 1 of ' + NOTES + '</p>' +
      '<button class="btn primary big" id="lyre-hit">PLUCK!</button> <span class="muted">(or press Space)</span>' +
      '<div id="lyre-result"></div></div>');
    var marker = m.querySelector("#lyre-marker");
    var note = 0, perfects = 0, goods = 0, pos = 0, dir = 1, speed = 0.9, last = 0, raf = null, alive = true, cooldown = false;
    function frame(ts) {
      if (!alive) return;
      var dt = last ? (ts - last) / 1000 : 0; last = ts;
      pos += dir * speed * dt;
      if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; }
      marker.style.left = (pos * 100) + "%";
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    function hit() {
      if (!alive || cooldown || note >= NOTES) return;
      cooldown = true; setTimeout(function () { cooldown = false; }, 220);
      var d = Math.abs(pos - 0.5);
      var res = d <= 0.04 ? "perfect" : d <= 0.15 ? "good" : "miss";
      if (res === "perfect") perfects++; else if (res === "good") goods++;
      m.querySelectorAll(".note")[note].classList.add(res);
      note++;
      app.sfx(res === "miss" ? "lose" : "peg", res === "perfect" ? 6 : 2);
      speed = 0.9 + note * 0.12;
      if (note >= NOTES) return finish();
      m.querySelector("#lyre-msg").textContent = (res === "perfect" ? "Perfect! " : res === "good" ? "Good! " : "Miss! ") + "Note " + (note + 1) + " of " + NOTES;
    }
    function finish() {
      alive = false;
      var r = GS.finishLyre(perfects, goods);
      app.sfx(perfects >= 3 ? "win" : "coin");
      m.querySelector("#lyre-msg").textContent = perfects + " perfect, " + goods + " good";
      m.querySelector("#lyre-hit").disabled = true;
      m.querySelector("#lyre-result").innerHTML = '<div class="reward-pop">+' + r.reward + '</div>' + (GS.sideStatus().lyreLeft > 0 ? '<button class="btn primary" id="lyre-again">Play again</button>' : "");
      var again = m.querySelector("#lyre-again"); if (again) again.onclick = function () { openLyre(app); };
      if (r.levelUps) app.levelUpNotice();
    }
    m.querySelector("#lyre-hit").onclick = hit;
    function key(e) { if (e.code === "Space" && modalRoot.contains(m)) { e.preventDefault(); hit(); } }
    document.addEventListener("keydown", key);
    app.setModalCleanup(function () { alive = false; if (raf) cancelAnimationFrame(raf); document.removeEventListener("keydown", key); });
  }

  P.registerActivity({ id: "lyre", name: "Lyre of Apollo", open: openLyre });
  P.registerHotspot({ id: "lyre", label: "Lyre of Apollo", x: 330, y: 465, w: 110, h: 120, opens: "lyre", order: 10 });
})();
