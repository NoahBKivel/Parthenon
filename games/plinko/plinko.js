/* games/plinko/plinko.js - Plinko. The outcome (left/right bounce per row) is decided by
 * GameState.plinkoDrop (core/state.js), using the payout tables in data/plinko.js; the canvas physics replays that path so the ball visibly
 * bounces through the pegs and lands in the decided slot. */
(function (global) {
  "use strict";
  var GS = global.GameState, Art = global.Art;
  var INK = "#1d1712";
  var ROWS = 12;
  var W = 640, H = 700;
  var SP = 44;            // horizontal peg spacing
  var TOP = 92;           // y of first peg row
  var VS = 43;            // vertical spacing
  var PEG_R = 6.5, BALL_R = 11;
  var SLOT_TOP = TOP + ROWS * VS + 6;
  var SLOT_H = 46;

  function pegX(r, j) { return W / 2 + (j - (r + 2) / 2) * SP; }  // row r has r+3 pegs, j = 0..r+2
  function slotX(k) { return W / 2 + (k - ROWS / 2) * SP; }       // slot k = 0..12

  var SLOT_COLORS = ["#d6332c", "#e2602a", "#ea8a2b", "#efb233", "#f0cf3f", "#c9d64a", "#9fd356",
                     "#c9d64a", "#f0cf3f", "#efb233", "#ea8a2b", "#e2602a", "#d6332c"];

  var ui = null; // current screen state

  function fmtMult(m) { return (m % 1 === 0 ? m.toFixed(0) : String(m)) + "x"; }
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }

  function render(root, app) {
    var risk = "medium";
    var bet = 25;
    root.innerHTML =
      '<div class="screen plinko-screen">' +
        '<div class="screen-head"><button class="btn back" data-act="hub">&#9664; Agora</button>' +
          '<h2 class="title-banner">PLINKO <small>Gambling Tents</small></h2>' +
          '<div class="balance-pill">' + Art.coin() + '<span data-balance></span></div></div>' +
        '<div class="plinko-layout">' +
          '<div class="plinko-board-wrap"><canvas id="plinko-canvas" width="' + W + '" height="' + H + '"></canvas>' +
            '<div class="plinko-result" id="plinko-result" hidden></div></div>' +
          '<div class="plinko-panel panel-wood">' +
            '<div class="panel-label">YOUR BET</div>' +
            '<div class="bet-row"><button class="btn small" data-bet="half">&#189;</button>' +
              '<input id="bet-input" type="number" min="' + GS.plinko.betMin + '" max="' + GS.plinko.betMax + '" value="' + bet + '" inputmode="numeric">' +
              '<button class="btn small" data-bet="double">2&#215;</button></div>' +
            '<div class="chip-row">' + [10, 25, 50, 100, 250].map(function (c) { return '<button class="chip" data-chip="' + c + '">' + c + '</button>'; }).join("") + '</div>' +
            '<div class="panel-label">RISK</div>' +
            '<div class="risk-row">' + ["low", "medium", "high"].map(function (r) { return '<button class="btn risk' + (r === risk ? " active" : "") + '" data-risk="' + r + '">' + r.toUpperCase() + '</button>'; }).join("") + '</div>' +
            '<div class="ev-note" id="ev-note"></div>' +
            '<button class="btn primary big drop-btn" id="drop-btn">DROP BALL</button>' +
            '<label class="auto-row"><input type="checkbox" id="auto-drop"> Keep dropping (auto)</label>' +
            '<div class="panel-label">RECENT DROPS</div>' +
            '<div class="history" id="plinko-history"><span class="muted">No drops yet</span></div>' +
            '<p class="fineprint">Fake drachma only. No real money is involved.</p>' +
          '</div>' +
        '</div>' +
      '</div>';

    var canvas = root.querySelector("#plinko-canvas");
    var ctx = canvas.getContext("2d");
    var input = root.querySelector("#bet-input");
    var dropBtn = root.querySelector("#drop-btn");
    var autoBox = root.querySelector("#auto-drop");
    var resultEl = root.querySelector("#plinko-result");
    var history = [];
    var balls = [];
    var slotFlash = {};
    var raf = null, last = 0, running = true;
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ui = { root: root };

    function table() { return GS.plinko.tables[risk]; }
    function updateEv() {
      root.querySelector("#ev-note").textContent = "Average return: about " + Math.round(GS.plinko.expectedReturn(risk) * 100) + "% of your bet";
      root.querySelectorAll("[data-risk]").forEach(function (b) { b.classList.toggle("active", b.dataset.risk === risk); });
    }
    function readBet() { var v = Math.floor(Number(input.value)); return isFinite(v) ? v : 0; }

    root.querySelectorAll("[data-chip]").forEach(function (b) { b.onclick = function () { input.value = b.dataset.chip; app.sfx("click"); }; });
    root.querySelectorAll("[data-bet]").forEach(function (b) {
      b.onclick = function () {
        var v = readBet() || GS.plinko.betMin;
        v = b.dataset.bet === "half" ? Math.floor(v / 2) : v * 2;
        input.value = Math.max(GS.plinko.betMin, Math.min(GS.plinko.betMax, v));
        app.sfx("click");
      };
    });
    root.querySelectorAll("[data-risk]").forEach(function (b) {
      b.onclick = function () { if (balls.length) return; risk = b.dataset.risk; updateEv(); app.sfx("click"); };
    });
    root.querySelector('[data-act="hub"]').onclick = function () { app.go("hub"); };

    function drop() {
      var b = readBet();
      var res = GS.plinkoDrop(b, risk);
      if (!res.ok) { app.toast(res.error, "bad"); autoBox.checked = false; app.sfx("bad"); return; }
      app.sfx("drop");
      resultEl.hidden = true;
      balls.push(makeBall(res));
      if (res.levelUps) app.levelUpNotice();
    }
    dropBtn.onclick = drop;

    function makeBall(res) {
      return { res: res, row: 0, x: W / 2 + (Math.random() - 0.5) * 6, y: 30, vx: 0, vy: 0, targetX: W / 2, targetY: TOP - 12,
               phase: "enter", t: 0, trail: [], done: false, squash: 0 };
    }

    function stepBall(ball, dt) {
      // dt in seconds
      var g = 2600;
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 7) ball.trail.shift();
      if (ball.phase === "enter") {
        ball.vy += g * dt;
        ball.y += ball.vy * dt;
        ball.x += (ball.targetX - ball.x) * Math.min(1, dt * 6);
        if (ball.y >= ball.targetY) { ball.y = ball.targetY; startHop(ball); }
        return;
      }
      if (ball.phase === "hop") {
        ball.t += dt;
        var T = ball.hopT;
        var p = Math.min(1, ball.t / T);
        ball.x = ball.fromX + (ball.toX - ball.fromX) * p;
        // parabolic arc from fromY to toY with a bounce height
        var lin = ball.fromY + (ball.toY - ball.fromY) * p;
        ball.y = lin - ball.hopH * 4 * p * (1 - p);
        if (p >= 1) {
          ball.x = ball.toX; ball.y = ball.toY;
          ball.squash = 1;
          app.sfx("peg", ball.row);
          ball.row++;
          if (ball.row >= ROWS) startFall(ball);
          else startHop(ball);
        }
        return;
      }
      if (ball.phase === "fall") {
        ball.vy += g * dt;
        ball.y += ball.vy * dt;
        ball.x += (slotX(ball.res.slot) - ball.x) * Math.min(1, dt * 8);
        var floor = SLOT_TOP + SLOT_H - BALL_R - 6;
        if (ball.y >= floor) {
          ball.y = floor; ball.bounces = (ball.bounces || 0) + 1;
          if (ball.bounces < 2 && ball.vy > 200) { ball.vy = -ball.vy * 0.35; }
          else { ball.phase = "landed"; ball.landT = 0; onLand(ball); }
        }
      }
      if (ball.phase === "landed") { ball.landT += dt; if (ball.landT > 0.9) ball.done = true; }
      if (ball.squash > 0) ball.squash = Math.max(0, ball.squash - dt * 6);
    }

    function startHop(ball) {
      var dir = ball.res.path[ball.row] ? 1 : -1;
      ball.phase = "hop"; ball.t = 0;
      ball.fromX = ball.x; ball.fromY = ball.y;
      var rights = 0; for (var i = 0; i <= ball.row; i++) rights += ball.res.path[i];
      // after this bounce the ball is between pegs of next row; its horizontal index
      // equals rights - (row+1)/2 in units of SP... compute directly:
      ball.toX = W / 2 + (rights - (ball.row + 1) / 2) * SP + (Math.random() - 0.5) * 3;
      ball.toY = ball.row + 1 < ROWS ? TOP + (ball.row + 1) * VS - PEG_R - BALL_R : TOP + ROWS * VS - 10;
      ball.hopT = 0.2 + Math.random() * 0.04;
      ball.hopH = 12 + Math.random() * 8;
      // small chance of a livelier bounce
      if (Math.random() < 0.15) ball.hopH += 8;
      void dir;
    }
    function startFall(ball) { ball.phase = "fall"; ball.vy = 60; }

    function onLand(ball) {
      var r = ball.res;
      slotFlash[r.slot] = 1;
      history.unshift(r);
      if (history.length > 8) history.pop();
      renderHistory();
      var won = r.net > 0;
      resultEl.hidden = false;
      resultEl.className = "plinko-result " + (won ? "win" : r.net === 0 ? "even" : "lose");
      resultEl.innerHTML = '<div class="res-mult">' + fmtMult(r.multiplier) + '</div>' +
        '<div class="res-text">' + (won ? "You won " : "You got back ") + '<b>' + fmt(r.payout) + '</b> drachma' +
        '<span class="res-net">' + (r.net > 0 ? "+" : "") + fmt(r.net) + ' net on a ' + fmt(r.bet) + ' bet</span></div>';
      app.sfx(r.multiplier >= 5 ? "bigwin" : won ? "win" : "lose");
      if (autoBox.checked) setTimeout(function () { if (running && autoBox.checked && !balls.some(function (b) { return !b.done && b.phase !== "landed"; })) drop(); }, 700);
    }

    function renderHistory() {
      var el = root.querySelector("#plinko-history");
      if (!history.length) { el.innerHTML = '<span class="muted">No drops yet</span>'; return; }
      el.innerHTML = history.map(function (r) {
        return '<span class="hist ' + (r.net > 0 ? "win" : "lose") + '" title="' + (r.net > 0 ? "+" : "") + r.net + '">' + fmtMult(r.multiplier) + '</span>';
      }).join("");
    }

    // ------------------------------------------------ drawing
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

    function draw() {
      // wooden frame
      ctx.clearRect(0, 0, W, H);
      rr(6, 6, W - 12, H - 12, 22); ctx.fillStyle = "#8a5a2b"; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      rr(22, 22, W - 44, H - 44, 16); ctx.fillStyle = "#5e4278"; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      // subtle pattern
      ctx.save(); rr(22, 22, W - 44, H - 44, 16); ctx.clip();
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      for (var yy = 30; yy < H; yy += 36) for (var xx = 30 + ((yy / 36) % 2) * 18; xx < W; xx += 36) { ctx.beginPath(); ctx.arc(xx, yy, 3, 0, 7); ctx.fill(); }
      ctx.restore();
      // title plate
      rr(W / 2 - 90, 28, 180, 38, 8); ctx.fillStyle = "#c89a62"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = "#4a2f18"; ctx.font = "26px 'Lilita One', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("PLINKO", W / 2, 48);
      // drop chute arrow
      ctx.fillStyle = "#f4c542"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(W / 2 - 12, 70); ctx.lineTo(W / 2 + 12, 70); ctx.lineTo(W / 2, 84); ctx.closePath(); ctx.fill(); ctx.stroke();

      // pegs
      for (var r = 0; r < ROWS; r++) {
        for (var j = 0; j < r + 3; j++) {
          var x = pegX(r, j), y = TOP + r * VS;
          ctx.beginPath(); ctx.arc(x + 2, y + 3, PEG_R, 0, 7); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fill();
          ctx.beginPath(); ctx.arc(x, y, PEG_R, 0, 7); ctx.fillStyle = "#f1d98a"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
          ctx.beginPath(); ctx.arc(x - 2, y - 2, 2, 0, 7); ctx.fillStyle = "#fff7d6"; ctx.fill();
        }
      }
      // slot dividers under the last peg row area
      // slots
      var tbl = table();
      for (var k = 0; k <= ROWS; k++) {
        var sx = slotX(k) - SP / 2 + 2, sw = SP - 4;
        var flash = slotFlash[k] || 0;
        var lift = flash * 6;
        rr(sx, SLOT_TOP + 6 - lift, sw, SLOT_H, 6); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fill();
        rr(sx, SLOT_TOP - lift, sw, SLOT_H, 6); ctx.fillStyle = SLOT_COLORS[k]; ctx.fill();
        ctx.lineWidth = flash > 0 ? 5 : 3; ctx.strokeStyle = flash > 0.2 ? "#fff" : INK; ctx.stroke();
        ctx.fillStyle = k <= 1 || k >= ROWS - 1 ? "#fff" : "#2a1d10";
        ctx.font = (tbl[k] >= 10 ? "15px" : "16px") + " 'Lilita One', sans-serif";
        ctx.fillText(fmtMult(tbl[k]), sx + sw / 2, SLOT_TOP + SLOT_H / 2 - lift + 1);
      }
      for (var kk in slotFlash) { slotFlash[kk] = Math.max(0, slotFlash[kk] - 0.02); }

      // balls
      balls.forEach(function (b) {
        b.trail.forEach(function (p, i) { ctx.beginPath(); ctx.arc(p.x, p.y, BALL_R * (i / b.trail.length) * 0.8, 0, 7); ctx.fillStyle = "rgba(255,220,120," + (0.25 * i / b.trail.length) + ")"; ctx.fill(); });
        var sq = b.squash * 0.25;
        ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1 + sq, 1 - sq);
        ctx.beginPath(); ctx.arc(2, 3, BALL_R, 0, 7); ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fill();
        var grd = ctx.createRadialGradient(-4, -4, 2, 0, 0, BALL_R);
        grd.addColorStop(0, "#fff4b8"); grd.addColorStop(0.5, "#f2c13d"); grd.addColorStop(1, "#c98d17");
        ctx.beginPath(); ctx.arc(0, 0, BALL_R, 0, 7); ctx.fillStyle = grd; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
        ctx.restore();
      });
    }

    function loop(ts) {
      if (!running) return;
      var dt = Math.min(0.033, last ? (ts - last) / 1000 : 0.016);
      last = ts;
      // substeps for stability
      for (var s = 0; s < 2; s++) balls.forEach(function (b) { if (!b.done) stepBall(b, dt / 2); });
      balls = balls.filter(function (b) { return !b.done; });
      var active = balls.some(function (b) { return b.phase !== "landed"; });
      dropBtn.disabled = false;
      dropBtn.textContent = active ? "DROP ANOTHER" : "DROP BALL";
      draw();
      raf = requestAnimationFrame(loop);
    }
    updateEv();
    raf = requestAnimationFrame(loop);
    return function cleanup() { running = false; if (raf) cancelAnimationFrame(raf); ui = null; };
  }

  function cardArt() {
    var pegs = "";
    for (var r = 0; r < 5; r++) for (var c = 0; c < r + 3; c++) pegs += '<circle cx="' + (60 + (c - (r + 2) / 2) * 14) + '" cy="' + (22 + r * 14) + '" r="3" fill="#f3d36a" stroke="#1d1712" stroke-width="1.5"/>';
    return '<svg viewBox="0 0 120 110"><rect x="8" y="4" width="104" height="100" rx="8" fill="#6d4a86" stroke="#1d1712" stroke-width="4"/>' + pegs +
      '<circle cx="66" cy="50" r="5" fill="#f4c542" stroke="#1d1712" stroke-width="2"/>' +
      ["#d8413a", "#e98b2e", "#e9c33a", "#9cc24a", "#e9c33a", "#e98b2e", "#d8413a"].map(function (c, i) { return '<rect x="' + (12 + i * 14) + '" y="86" width="12" height="14" fill="' + c + '" stroke="#1d1712" stroke-width="2"/>'; }).join("") + '</svg>';
  }

  var P = global.Parthenon;
  // Register Plinko as a casino game: its own screen, a top-bar button, a hub hotspot,
  // and the featured card in the Gambling Tents.
  P.registerGame({
    id: "plinko",
    name: "Plinko",
    nav: { label: "Plinko", order: 2 },
    tents: {
      order: 0,
      featured: true,
      description: "Drop a golden ball through the pegs. Edge slots pay up to 15x (58x on high risk).",
      art: cardArt
    },
    render: render
  });
  P.registerHotspot({ id: "coins", label: "Play Plinko", x: 600, y: 480, w: 200, h: 120, opens: "plinko", order: 2 });
  P.registerHotspot({ id: "plinko", label: "Plinko", x: 1500, y: 780, w: 170, h: 200, opens: "plinko", order: 7 });

  global.Plinko = { render: render, geometry: { slotX: slotX, pegX: pegX, W: W, H: H } };
})(window);
