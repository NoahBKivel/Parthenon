/* The Parthenon - UI controller. Talks to the economy only via GameState. */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art;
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
  GS.subscribe(function () { refreshTop(); if (current === "hub") refreshHubOverlay(); });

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
  function go(name) {
    closeModal();
    if (cleanup) { cleanup(); cleanup = null; }
    current = name;
    stage.scrollTop = 0;
    switch (name) {
      case "hub": renderHub(); break;
      case "plinko": cleanup = window.Plinko.render(stage, api) || null; break;
      case "tents": renderTents(); break;
      case "shop": renderShop(); break;
      case "market": renderMarket(); break;
      case "quests": renderHub(); current = "hub"; openQuest(); break;
      case "profile": renderProfile(); break;
      default: renderHub(); current = "hub";
    }
    refreshTop();
    try { history.replaceState(null, "", "#" + current); } catch (e) {}
  }

  var api = { go: go, toast: toast, sfx: sfx, levelUpNotice: levelUpNotice, openModal: openModal, closeModal: closeModal };

  // ------------------------------------------------------------ HUB
  // positions are scene coordinates in the 1600x900 viewBox (xMidYMid meet)
  var HOTSPOTS = [
    { id: "temple", label: "Zeus's Quests", x: 790, y: 230, w: 600, h: 290, act: "quest" },
    { id: "coins", label: "Play Plinko", x: 600, y: 480, w: 200, h: 120, act: "plinko" },
    { id: "shop", label: "Zeus's Zany Accessories", x: 470, y: 700, w: 340, h: 250, act: "shop" },
    { id: "market", label: "Agora Market", x: 840, y: 740, w: 270, h: 230, act: "market" },
    { id: "daily", label: "Daily Gift", x: 1300, y: 515, w: 150, h: 130, act: "daily" },
    { id: "tents", label: "Gambling Tents", x: 1290, y: 710, w: 320, h: 250, act: "tents" },
    { id: "plinko", label: "Plinko", x: 1500, y: 780, w: 170, h: 200, act: "plinko" },
    { id: "wheel", label: "Prize Wheel (coming soon)", x: 1090, y: 770, w: 120, h: 160, act: "wheel" },
    { id: "oracle", label: "Oracle Stones (memory)", x: 140, y: 750, w: 160, h: 150, act: "memory" },
    { id: "lyre", label: "Lyre of Apollo", x: 330, y: 465, w: 110, h: 120, act: "lyre" }
  ];
  var FIND_POS = { bush: [50, 690], column: [1170, 300], barrel: [1000, 640], rock: [520, 860], flowers: [930, 440] };
  var OSTRAKA_POS = { temple: [660, 380], cart: [150, 600], grove: [110, 470], coins: [690, 520], stall: [560, 760], tents: [1420, 640], well: [1050, 520], steps: [960, 360] };

  function sparkleSvg() {
    return '<svg viewBox="0 0 40 40"><path d="M20 2 L24 15 L38 20 L24 25 L20 38 L16 25 L2 20 L16 15 Z" fill="#fff3a0" stroke="#1d1712" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="20" r="4" fill="#fff"/></svg>';
  }
  function ostrakonSvg() {
    return '<svg viewBox="0 0 44 36"><path d="M6 22 Q4 8 18 5 Q34 2 40 14 Q42 28 28 32 Q12 34 6 22Z" fill="#d98a52" stroke="#1d1712" stroke-width="3"/><path d="M14 18 Q22 12 30 18 M16 24 Q22 20 28 24" stroke="#6b3a1c" stroke-width="2.5" fill="none"/></svg>';
  }

  function renderHub() {
    stage.innerHTML = '<div class="hub" id="hub">' + window.Hub.scene() +
      '<div class="hub-title">Welcome to the Agora of the Parthenon</div>' +
      '<div id="hub-hotspots"></div><div id="hub-finds"></div>' +
      '<div class="quest-tracker" id="quest-tracker"></div>' +
      '<div class="hub-hint"><b>Tip:</b> Click places on the map. Look for sparkles to find hidden drachma, and check the Daily Gift every day.</div>' +
      '</div>';
    var hs = stage.querySelector("#hub-hotspots");
    HOTSPOTS.forEach(function (h) {
      var b = document.createElement("button");
      b.className = "hotspot"; b.dataset.hotspot = h.id; b.dataset.sx = h.x; b.dataset.sy = h.y; b.dataset.sw = h.w; b.dataset.sh = h.h;
      b.setAttribute("aria-label", h.label);
      b.innerHTML = '<span class="hs-label">' + h.label + '</span>';
      b.onclick = function () { sfx("click"); hotspotAction(h.act); };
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
    refreshHubOverlay();
  }

  function hotspotAction(act) {
    if (act === "quest") openQuest();
    else if (act === "daily") openDaily();
    else if (act === "memory") openMemory();
    else if (act === "lyre") openLyre();
    else if (act === "wheel") openModal("PRIZE WHEEL", '<div class="center"><p style="font-size:20px">The Prize Wheel is coming soon to the Gambling Tents.</p><p>Meanwhile, try <b>Plinko</b>, the featured game!</p><button class="btn primary" id="go-plinko">Play Plinko</button></div>').querySelector("#go-plinko").onclick = function () { go("plinko"); };
    else go(act);
  }

  function sceneTransform() {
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
    var t = sceneTransform(); if (!t) return;
    stage.querySelectorAll(".hotspot").forEach(function (el) { place(el, t, +el.dataset.sx, +el.dataset.sy, +el.dataset.sw, +el.dataset.sh); });
    stage.querySelectorAll(".sparkle").forEach(function (el) { place(el, t, +el.dataset.sx, +el.dataset.sy); });
  }
  window.addEventListener("resize", layoutHub);

  function refreshHubOverlay() {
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
        if (r.ok) { sfx("coin"); toast("You found <b>" + r.reward + "</b> hidden drachma!", "good"); }
      };
    });
    finds.querySelectorAll("[data-ostrakon]").forEach(function (b) {
      b.onclick = function () {
        var r = GS.findOstrakon(b.dataset.ostrakon);
        if (r.ok) { sfx("coin"); var q = GS.questStatus(); toast("Found a painted ostrakon! (" + Math.min(q.def.target, r.count) + "/" + q.def.target + ") +10 drachma", "good"); }
      };
    });
    layoutHub();
    var qt = stage.querySelector("#quest-tracker");
    var q = GS.questStatus();
    var d = GS.dailyStatus();
    qt.innerHTML = '<h3>Quest from ' + esc(q.def.giver) + '</h3><p>' + esc(q.def.text) + '</p>' +
      '<div class="progress"><span style="width:' + Math.round(100 * q.progress / q.def.target) + '%"></span></div>' +
      '<p style="margin:4px 0 6px">' + q.progress + ' / ' + q.def.target + (q.complete ? ' - <b>Complete!</b>' : '') + '</p>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn small ' + (q.complete ? "primary" : "") + '" data-open-quest>' + (q.complete ? "Claim reward" : "View quest") + '</button>' +
      '<button class="btn small ' + (d.claimed ? "" : "gold") + '" data-open-daily>' + (d.claimed ? "Daily: claimed" : "Daily gift!") + '</button></div>';
    qt.querySelector("[data-open-quest]").onclick = function () { openQuest(); };
    qt.querySelector("[data-open-daily]").onclick = function () { openDaily(); };
  }

  // ------------------------------------------------------------ DAILY
  function openDaily() {
    var d = GS.dailyStatus();
    var days = "";
    for (var i = 1; i <= 7; i++) {
      var cls = "";
      if (d.claimed ? i <= d.streak : i < d.nextStreak) cls = "done";
      if (!d.claimed && i === Math.min(d.nextStreak, 7)) cls = "today";
      var rew = 150 + Math.min(i - 1, 6) * 50;
      days += '<div class="day ' + cls + '">Day ' + i + '<b>' + rew + '</b>' + Art.coin() + '</div>';
    }
    var m = openModal("DAILY GIFT",
      '<div class="center"><p>Zeus leaves a gift at the amphora once per day. Keep a streak going for bigger gifts!</p>' +
      '<div class="daily-days">' + days + '</div>' +
      '<div id="daily-msg">' + (d.claimed ? '<p><b>Already claimed today.</b> Current streak: ' + d.streak + ' day' + (d.streak === 1 ? "" : "s") + '. Come back tomorrow!</p>' : '<p>Streak: ' + (d.nextStreak - 1) + ' &rarr; today you get <b>' + d.reward + '</b> drachma.</p>') + '</div>' +
      '<button class="btn primary big" id="claim-daily" ' + (d.claimed ? "disabled" : "") + '>' + (d.claimed ? "CLAIMED" : "CLAIM " + d.reward + " DRACHMA") + '</button></div>');
    m.querySelector("#claim-daily").onclick = function () {
      var r = GS.claimDaily();
      if (!r.ok) { toast(r.error, "bad"); return; }
      sfx("coin");
      m.querySelector("#daily-msg").innerHTML = '<div class="reward-pop">+' + r.reward + '</div><p>Day ' + r.streak + ' streak! See you tomorrow.</p>';
      var btn = m.querySelector("#claim-daily"); btn.disabled = true; btn.textContent = "CLAIMED";
      m.querySelectorAll(".day").forEach(function (el, idx) { el.classList.remove("today"); if (idx < r.streak) el.classList.add("done"); });
      if (r.levelUps) levelUpNotice();
    };
  }

  // ------------------------------------------------------------ QUESTS
  function openQuest() {
    var q = GS.questStatus();
    var giverLook = { "Zeus": null };
    var portrait = q.def.giver === "Zeus"
      ? '<svg viewBox="0 0 120 130"><circle cx="60" cy="62" r="40" fill="#efbf98" stroke="#1d1712" stroke-width="4"/><path d="M22 60 Q20 120 60 118 Q100 120 98 60 Q80 74 60 72 Q40 74 22 60Z" fill="#eef1f4" stroke="#1d1712" stroke-width="4"/><circle cx="45" cy="50" r="5" fill="#1d1712"/><circle cx="75" cy="50" r="5" fill="#1d1712"/><path d="M20 40 Q30 10 60 16 Q90 10 100 40 Q80 26 60 28 Q40 26 20 40Z" fill="#e6eaee" stroke="#1d1712" stroke-width="4"/><path d="M14 44 Q30 14 50 34 M106 44 Q90 14 70 34" stroke="#d9b233" stroke-width="7" fill="none"/></svg>'
      : Art.citizenSvg((GS.npcs.filter(function (n) { return q.def.giver.indexOf(n.name) >= 0; })[0] || GS.npcs[2]).look);
    void giverLook;
    var m = openModal("QUEST BOARD",
      '<div class="quest-giver"><div class="portrait">' + portrait + '</div>' +
      '<div class="speech"><b>' + esc(q.def.giver) + ' says:</b><br>' + esc(q.def.text) + '</div></div>' +
      '<div style="margin-top:14px"><div class="progress"><span style="width:' + Math.round(100 * q.progress / q.def.target) + '%"></span></div>' +
      '<p>Progress: <b>' + q.progress + ' / ' + q.def.target + '</b> &middot; Reward: <b>' + q.def.reward + '</b> drachma + ' + q.def.xp + ' XP &middot; Quests completed: ' + q.done + '</p></div>' +
      (q.def.type === "ostraka" && !q.complete ? '<p class="muted">Look for painted pottery shards around the agora map.</p>' : "") +
      '<div class="center" style="display:flex;gap:10px;justify-content:center"><button class="btn primary big" id="claim-quest" ' + (q.complete ? "" : "disabled") + '>CLAIM REWARD</button>' +
      '<button class="btn" id="skip-quest">Ask for another quest</button></div>');
    m.querySelector("#claim-quest").onclick = function () {
      var r = GS.claimQuest();
      if (!r.ok) { toast(r.error, "bad"); return; }
      sfx("coin"); toast("Quest complete! +" + r.reward + " drachma", "good");
      if (r.levelUps) levelUpNotice();
      openQuest();
    };
    m.querySelector("#skip-quest").onclick = function () { GS.skipQuest(); openQuest(); };
  }

  // ------------------------------------------------------------ MEMORY (Oracle Stones)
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
  function openMemory() {
    var st = GS.sideStatus();
    if (st.memoryLeft <= 0) { openModal("ORACLE STONES", '<div class="center"><p>The Oracle is resting. You have played all 3 games today. Come back tomorrow!</p></div>'); return; }
    var start = GS.startSideGame("memory");
    var deck = [];
    for (var i = 0; i < 8; i++) { deck.push(i, i); }
    for (var k = deck.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = deck[k]; deck[k] = deck[j]; deck[j] = t; }
    var m = openModal("ORACLE STONES",
      '<div class="center"><p>Match all 8 pairs of symbols. Fewer moves means more drachma. Games left today after this one: ' + start.left + '</p>' +
      '<div>Moves: <b id="mem-moves">0</b> &middot; Pairs: <b id="mem-pairs">0</b>/8</div>' +
      '<div class="memory-grid">' + deck.map(function (v, idx) { return '<button class="mcard" data-idx="' + idx + '" data-v="' + v + '" aria-label="Stone"><span class="back">?</span><span class="face">' + symbolSvg(v) + '</span></button>'; }).join("") + '</div>' +
      '<div id="mem-result"></div></div>');
    var first = null, lock = false, moves = 0, pairs = 0;
    m.querySelectorAll(".mcard").forEach(function (card) {
      card.onclick = function () {
        if (lock || card.classList.contains("up") || card.classList.contains("matched")) return;
        sfx("flip");
        card.classList.add("up");
        if (!first) { first = card; return; }
        moves++;
        m.querySelector("#mem-moves").textContent = moves;
        if (first.dataset.v === card.dataset.v) {
          first.classList.add("matched"); card.classList.add("matched"); first = null; pairs++;
          m.querySelector("#mem-pairs").textContent = pairs;
          sfx("peg", pairs);
          if (pairs === 8) {
            var r = GS.finishMemory(moves, 0);
            sfx("win");
            m.querySelector("#mem-result").innerHTML = '<div class="reward-pop">+' + r.reward + '</div><p>The Oracle rewards your memory!</p>' + (GS.sideStatus().memoryLeft > 0 ? '<button class="btn primary" id="mem-again">Play again</button>' : "");
            var again = m.querySelector("#mem-again"); if (again) again.onclick = openMemory;
            if (r.levelUps) levelUpNotice();
          }
        } else {
          lock = true;
          var a = first, b = card; first = null;
          setTimeout(function () { a.classList.remove("up"); b.classList.remove("up"); lock = false; }, 750);
        }
      };
    });
  }

  // ------------------------------------------------------------ LYRE (timing)
  function openLyre() {
    var st = GS.sideStatus();
    if (st.lyreLeft <= 0) { openModal("LYRE OF APOLLO", '<div class="center"><p>Your fingers are tired. You have played all 3 rounds today. Come back tomorrow!</p></div>'); return; }
    var start = GS.startSideGame("lyre");
    var NOTES = 8;
    var m = openModal("LYRE OF APOLLO",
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
      sfx(res === "miss" ? "lose" : "peg", res === "perfect" ? 6 : 2);
      speed = 0.9 + note * 0.12;
      if (note >= NOTES) return finish();
      m.querySelector("#lyre-msg").textContent = (res === "perfect" ? "Perfect! " : res === "good" ? "Good! " : "Miss! ") + "Note " + (note + 1) + " of " + NOTES;
    }
    function finish() {
      alive = false;
      var r = GS.finishLyre(perfects, goods);
      sfx(perfects >= 3 ? "win" : "coin");
      m.querySelector("#lyre-msg").textContent = perfects + " perfect, " + goods + " good";
      m.querySelector("#lyre-hit").disabled = true;
      m.querySelector("#lyre-result").innerHTML = '<div class="reward-pop">+' + r.reward + '</div>' + (GS.sideStatus().lyreLeft > 0 ? '<button class="btn primary" id="lyre-again">Play again</button>' : "");
      var again = m.querySelector("#lyre-again"); if (again) again.onclick = openLyre;
      if (r.levelUps) levelUpNotice();
    }
    m.querySelector("#lyre-hit").onclick = hit;
    function key(e) { if (e.code === "Space" && modalRoot.contains(m)) { e.preventDefault(); hit(); } }
    document.addEventListener("keydown", key);
    modalCleanup = function () { alive = false; if (raf) cancelAnimationFrame(raf); document.removeEventListener("keydown", key); };
  }

  // ------------------------------------------------------------ TENTS
  function miniPlinko() {
    var pegs = "";
    for (var r = 0; r < 5; r++) for (var c = 0; c < r + 3; c++) pegs += '<circle cx="' + (60 + (c - (r + 2) / 2) * 14) + '" cy="' + (22 + r * 14) + '" r="3" fill="#f3d36a" stroke="#1d1712" stroke-width="1.5"/>';
    return '<svg viewBox="0 0 120 110"><rect x="8" y="4" width="104" height="100" rx="8" fill="#6d4a86" stroke="#1d1712" stroke-width="4"/>' + pegs +
      '<circle cx="66" cy="50" r="5" fill="#f4c542" stroke="#1d1712" stroke-width="2"/>' +
      ["#d8413a", "#e98b2e", "#e9c33a", "#9cc24a", "#e9c33a", "#e98b2e", "#d8413a"].map(function (c, i) { return '<rect x="' + (12 + i * 14) + '" y="86" width="12" height="14" fill="' + c + '" stroke="#1d1712" stroke-width="2"/>'; }).join("") + '</svg>';
  }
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
  function renderTents() {
    var games = [
      { n: "Prize Wheel", a: miniWheel() }, { n: "Slots", a: miniSlots() }, { n: "Blackjack", a: miniCards() },
      { n: "Dice (Craps)", a: miniDice() }, { n: "Poker", a: miniPoker() }
    ];
    stage.innerHTML = '<div class="screen"><div class="screen-head"><button class="btn back" data-nav="hub">&#9664; Agora</button><h2 class="title-banner">GAMBLING TENTS</h2><div class="balance-pill">' + Art.coin() + '<span data-balance></span></div></div>' +
      '<div class="game-grid"><div class="game-card featured"><div class="ribbon">FEATURED</div><div class="art">' + miniPlinko() + '</div><h3>Plinko</h3><p>Drop a golden ball through the pegs. Edge slots pay up to 15x (58x on high risk).</p><button class="btn primary" data-nav="plinko">PLAY PLINKO</button></div>' +
      games.map(function (g) { return '<div class="game-card coming"><div class="soon">COMING SOON</div><div class="art">' + g.a + '</div><h3>' + g.n + '</h3><p>Coming soon to the tents.</p><button class="btn" disabled>COMING SOON</button></div>'; }).join("") +
      '</div><p class="center fineprint" style="margin-top:18px">All games use fake in-game drachma only. No real money.</p></div>';
  }

  // ------------------------------------------------------------ SHOP
  var shopTab = "all";
  function lockSvg() { return '<svg class="lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="12" rx="2" fill="#f0c23a" stroke="#1d1712" stroke-width="2.5"/><path d="M8 10 V7 a4 4 0 0 1 8 0 V10" fill="none" stroke="#1d1712" stroke-width="2.5"/></svg>'; }
  function renderShop(previewLook) {
    var s = GS.getState();
    var look = previewLook || s.player.equipped;
    var tabs = ["all", "hat", "toga", "belt", "boots"];
    var items = GS.items.filter(function (it) { return it.shop && (shopTab === "all" || it.slot === shopTab); });
    stage.innerHTML = '<div class="screen"><div class="screen-head"><button class="btn back" data-nav="hub">&#9664; Agora</button><h2 class="title-banner">ZEUS\'S ZANY ACCESSORIES</h2><div class="balance-pill">' + Art.coin() + '<span data-balance></span></div></div>' +
      '<div class="shop-layout"><div class="panel-wood preview-box"><div class="panel-label">FITTING MIRROR</div><div id="shop-preview">' + Art.citizenSvg(look) + '</div>' +
      '<p class="muted">Hover an item to try it on.</p><button class="btn blue" data-nav="profile">Open Player Account</button></div>' +
      '<div class="panel-wood" style="padding:14px"><div class="tabs">' + tabs.map(function (t) { return '<button class="tab' + (shopTab === t ? " active" : "") + '" data-tab="' + t + '">' + (t === "all" ? "All" : t.charAt(0).toUpperCase() + t.slice(1) + "s") + '</button>'; }).join("") + '</div>' +
      '<div class="item-grid">' + items.map(function (it) {
        var owned = (s.player.inventory[it.id] || 0);
        return '<div class="item-card" data-preview="' + it.id + '">' + Art.itemIcon(it.id) + '<div class="iname">' + esc(it.name) + '</div><div class="rarity ' + it.rarity + '">' + it.rarity + '</div>' +
          (owned ? '<div style="margin-top:4px"><span class="tag">Owned' + (owned > 1 ? " x" + owned : "") + '</span></div>' : '<div style="margin:4px 0"><span class="price">' + Art.coin() + it.shop + '</span></div><button class="btn small primary" data-buy="' + it.id + '">Buy</button>') + '</div>';
      }).join("") + '</div>' +
      '<p class="fineprint">Some legendary looks are never sold here. Find them in the Agora Market.</p></div></div></div>';
    stage.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { shopTab = b.dataset.tab; renderShop(); }; });
    stage.querySelectorAll("[data-preview]").forEach(function (c) {
      c.onmouseenter = function () {
        var it = GS.item(c.dataset.preview); var l = Object.assign({}, GS.getState().player.equipped); l[it.slot] = it.id;
        stage.querySelector("#shop-preview").innerHTML = Art.citizenSvg(l);
      };
      c.onmouseleave = function () { stage.querySelector("#shop-preview").innerHTML = Art.citizenSvg(GS.getState().player.equipped); };
    });
    stage.querySelectorAll("[data-buy]").forEach(function (b) {
      b.onclick = function () {
        var r = GS.buyFromShop(b.dataset.buy);
        if (!r.ok) { toast(r.error, "bad"); sfx("bad"); return; }
        sfx("coin");
        var id = b.dataset.buy;
        renderShop();
        toast("Bought <b>" + esc(r.item.name) + "</b>! <button class=\"btn small\" data-equip-now=\"" + id + "\">Wear it</button>", "good", 5000);
      };
    });
  }
  toastRoot.addEventListener("click", function (e) {
    var b = e.target.closest("[data-equip-now]");
    if (b) { GS.equip(b.dataset.equipNow); toast("Equipped!", "good", 1500); b.closest(".toast").remove(); if (current === "shop") renderShop(); if (current === "profile") renderProfile(); }
  });

  // ------------------------------------------------------------ PROFILE
  var profileTab = "all";
  function renderProfile() {
    var s = GS.getState(), p = s.player;
    var tabs = ["all", "hat", "toga", "belt", "boots"];
    var items = GS.items.filter(function (it) { return profileTab === "all" || it.slot === profileTab; });
    var need = GS.xpForLevel(p.level);
    var ownedCount = GS.items.filter(function (it) { return (p.inventory[it.id] || 0) > 0; }).length;
    stage.innerHTML = '<div class="screen plain"><div class="account-panel">' +
      '<div class="account-head"><h2>PLAYER ACCOUNT</h2><button class="close" data-nav="hub" aria-label="Close">&#10005;</button></div>' +
      '<div class="account-body">' +
        '<div><div class="avatar-frame">' + Art.citizenSvg(p.equipped) + '</div>' +
          '<div class="center" style="margin-top:8px;display:flex;flex-direction:column;gap:6px">' +
          ["hat", "belt"].map(function (sl) { return p.equipped[sl] ? '<button class="btn small" data-unequip="' + sl + '">Remove ' + sl + '</button>' : ""; }).join("") + '</div></div>' +
        '<div><div class="pname"><span id="pname">' + esc(p.name) + '</span><button class="btn small" id="rename">Rename</button></div>' +
          '<div class="vip-pill">VIP: ' + GS.vipLevel() + '</div>' +
          '<div class="balance-row"><div class="balance-box">' + Art.coin() + fmt(p.drachma) + '</div><button class="plus-btn" data-nav="market" title="Visit the Agora Market">+</button></div>' +
          '<div class="level-line">Level <b>' + p.level + '</b> &middot; XP ' + p.xp + ' / ' + need + ' &middot; Collection ' + ownedCount + ' / ' + GS.items.length +
          '<div class="progress"><span style="width:' + Math.round(100 * p.xp / need) + '%"></span></div></div>' +
          '<p class="muted" style="margin-top:8px">Wearing: ' + ["hat", "toga", "belt", "boots"].map(function (sl) { return p.equipped[sl] ? esc(GS.item(p.equipped[sl]).name) : "no " + sl; }).join(", ") + '</p></div>' +
        '<div class="collection"><h3>YOUR COSMETICS</h3>' +
          '<div class="tabs" style="justify-content:center">' + tabs.map(function (t) { return '<button class="tab' + (profileTab === t ? " active" : "") + '" data-ptab="' + t + '">' + (t === "all" ? "All" : t.charAt(0).toUpperCase() + t.slice(1) + "s") + '</button>'; }).join("") + '</div>' +
          '<div class="item-grid">' + items.map(function (it) {
            var owned = (p.inventory[it.id] || 0) > 0;
            var equipped = p.equipped[it.slot] === it.id;
            return '<div class="item-card' + (owned ? "" : " locked") + (equipped ? " equipped" : "") + '" data-item="' + it.id + '" title="' + (owned ? "Click to wear" : "Locked: find it in the shop or market") + '">' +
              (owned ? "" : lockSvg()) + Art.itemIcon(it.id) + '<div class="iname">' + esc(it.name) + '</div>' +
              (equipped ? '<span class="tag">Equipped</span>' : owned ? '<span class="tag">Owned' + (p.inventory[it.id] > 1 ? " x" + p.inventory[it.id] : "") + '</span>' : '<span class="tag">Locked</span>') + '</div>';
          }).join("") + '</div><p class="equip-hint">Click an owned item to wear it. Locked items can be bought at Zeus\'s Zany Accessories or from other players in the Agora Market.</p></div>' +
        '<div class="stats-grid">' +
          '<div class="stat-box"><b>' + s.stats.plinkoPlays + '</b><span>Plinko drops</span></div>' +
          '<div class="stat-box"><b>' + fmt(s.stats.biggestWin) + '</b><span>Biggest Plinko profit</span></div>' +
          '<div class="stat-box"><b>' + s.stats.memoryWins + '</b><span>Oracle Stones solved</span></div>' +
          '<div class="stat-box"><b>' + s.questsDone + '</b><span>Quests completed</span></div>' +
          '<div class="stat-box"><b>' + s.stats.trades + '</b><span>Market trades</span></div>' +
          '<div class="stat-box"><b>' + s.daily.streak + '</b><span>Daily streak</span></div></div>' +
        '<div class="ledger"><h3 style="font-family:var(--display);font-weight:normal;margin:4px 0">DRACHMA LEDGER</h3>' +
          (s.ledger.length ? '<table>' + s.ledger.slice(0, 10).map(function (l) { return '<tr><td>' + esc(l.note) + '</td><td class="amt ' + (l.amount >= 0 ? "pos" : "neg") + '">' + (l.amount >= 0 ? "+" : "") + fmt(l.amount) + '</td><td class="amt">' + fmt(l.balance) + '</td></tr>'; }).join("") + '</table>' : '<p class="muted">No transactions yet.</p>') + '</div>' +
        '<div class="account-actions"><button class="btn primary" data-nav="hub">BACK TO AGORA</button><button class="btn blue" data-nav="shop">SHOP</button><button class="btn gold" data-nav="market">MARKET</button><button class="btn small danger" id="reset-save">Reset progress</button></div>' +
      '</div></div></div>';
    stage.querySelectorAll("[data-ptab]").forEach(function (b) { b.onclick = function () { profileTab = b.dataset.ptab; renderProfile(); }; });
    stage.querySelectorAll(".collection [data-item]").forEach(function (c) {
      c.onclick = function () {
        var id = c.dataset.item;
        if (!GS.owned(id)) { toast("Locked! Buy it at the shop or market.", "bad", 2000); return; }
        var it = GS.item(id);
        if (GS.getState().player.equipped[it.slot] === id) { if (it.slot === "hat" || it.slot === "belt") GS.unequip(it.slot); }
        else { var r = GS.equip(id); if (!r.ok) { toast(r.error, "bad"); return; } }
        sfx("click"); renderProfile();
      };
    });
    stage.querySelectorAll("[data-unequip]").forEach(function (b) { b.onclick = function () { GS.unequip(b.dataset.unequip); renderProfile(); }; });
    stage.querySelector("#rename").onclick = function () {
      var span = stage.querySelector("#pname");
      var input = document.createElement("input"); input.value = GS.getState().player.name; input.maxLength = 16;
      span.replaceWith(input); input.focus(); input.select();
      function done() { var r = GS.setName(input.value); if (!r.ok) toast(r.error, "bad"); renderProfile(); }
      input.onblur = done; input.onkeydown = function (e) { if (e.key === "Enter") input.blur(); };
    };
    stage.querySelector("#reset-save").onclick = function () {
      var m = openModal("RESET PROGRESS", '<div class="center"><p>Erase your save and start over with 1,000 drachma?</p><button class="btn danger" id="confirm-reset">Yes, reset</button> <button class="btn" id="cancel-reset">Cancel</button></div>');
      m.querySelector("#confirm-reset").onclick = function () { GS.resetAll(); closeModal(); renderProfile(); };
      m.querySelector("#cancel-reset").onclick = closeModal;
    };
  }

  // ------------------------------------------------------------ MARKET
  var marketTab = "browse";
  function npcLook(id) { var n = GS.npcs.filter(function (x) { return x.id === id; })[0]; return n ? n.look : {}; }
  function renderMarket() {
    GS.marketTick();
    var s = GS.getState();
    var all = GS.listings();
    var browse = all.filter(function (l) { return !l.mine; }).sort(function (a, b) { return a.price - b.price; });
    var mine = all.filter(function (l) { return l.mine; });
    var offers = GS.offers();
    var spare = [];
    Object.keys(s.player.inventory).forEach(function (id) { var n = GS.availableCount(id); for (var i = 0; i < n; i++) { spare.push(id); break; } });

    stage.innerHTML = '<div class="screen"><div class="screen-head"><button class="btn back" data-nav="hub">&#9664; Agora</button><h2 class="title-banner">AGORA MARKET <small>player stalls</small></h2><div class="balance-pill">' + Art.coin() + '<span data-balance></span></div></div>' +
      '<div class="market-layout"><div class="panel-wood market-main">' +
        '<div class="sim-note"><b>Prototype note:</b> the other citizens are simulated players running locally in your browser. In the online version a server will hold real players\' stalls, balances and trades.</div>' +
        '<div class="tabs"><button class="tab' + (marketTab === "browse" ? " active" : "") + '" data-mtab="browse">Browse stalls (' + browse.length + ')</button><button class="tab' + (marketTab === "mine" ? " active" : "") + '" data-mtab="mine">My stall (' + mine.length + '/6)</button></div>' +
        (marketTab === "browse"
          ? '<div class="listing-grid">' + (browse.length ? browse.map(function (l) {
              var it = GS.item(l.itemId);
              var ratio = l.price / Math.max(1, it.value);
              return '<div class="listing"><div class="seller-tag"><span>' + Art.citizenSvg(npcLook(l.sellerId)) + '</span><span class="seller">' + esc(l.seller) + '\'s stall</span></div>' +
                Art.itemIcon(l.itemId) + '<div class="iname"><b>' + esc(it.name) + '</b></div><div class="rarity ' + it.rarity + '">' + it.rarity + '</div>' +
                '<div class="price">' + Art.coin() + fmt(l.price) + '</div><div class="deal' + (ratio > 1.15 ? " high" : "") + '">' + (ratio <= 0.9 ? "Good deal" : ratio > 1.15 ? "Pricey" : "Fair price") + ' &middot; value ~' + it.value + '</div>' +
                '<button class="btn small primary" data-buy-listing="' + l.id + '" style="margin-top:4px">Buy</button></div>';
            }).join("") : '<p class="muted">The stalls are empty right now. Check back soon.</p>') + '</div>'
          : '<div class="stall-row"><label>Item: <select id="list-item">' + (spare.length ? spare.map(function (id) { return '<option value="' + id + '">' + esc(GS.item(id).name) + ' (x' + GS.availableCount(id) + ', value ~' + GS.item(id).value + ')</option>'; }).join("") : '<option value="">No spare items</option>') + '</select></label>' +
            '<label>Price: <input id="list-price" type="number" min="1" value="100"></label><button class="btn primary" id="list-btn"' + (spare.length ? "" : " disabled") + '>List for sale</button></div>' +
            '<p class="muted">Only spare items can be listed: unequip an item first to sell it. Buyers are more likely to buy at or below an item\'s value.</p>' +
            '<div class="listing-grid">' + (mine.length ? mine.map(function (l) {
              var it = GS.item(l.itemId);
              return '<div class="listing mine">' + Art.itemIcon(l.itemId) + '<div><b>' + esc(it.name) + '</b></div><div class="price">' + Art.coin() + fmt(l.price) + '</div><div class="seller">waiting for a buyer</div><button class="btn small" data-cancel="' + l.id + '">Take back</button></div>';
            }).join("") : '<p class="muted">Your stall is empty.</p>') + '</div>') +
      '</div>' +
      '<div class="panel-wood market-side"><div class="panel-label">TRADE OFFERS</div>' +
        (offers.length ? offers.map(function (o) {
          var text = o.kind === "buy"
            ? '<b>' + esc(o.from) + '</b> wants to buy your <b>' + esc(GS.item(o.wantItem).name) + '</b> for <b>' + fmt(o.drachma) + '</b> drachma.'
            : '<b>' + esc(o.from) + '</b> offers you a <b>' + esc(GS.item(o.giveItem).name) + '</b> for <b>' + fmt(o.drachma) + '</b> drachma.';
          return '<div class="offer">' + text + '<div class="row"><button class="btn small primary" data-accept="' + o.id + '">Accept</button><button class="btn small" data-decline="' + o.id + '">Decline</button></div></div>';
        }).join("") : '<p class="muted">No offers right now. Other citizens send offers from time to time while you play.</p>') +
        '<div class="panel-label">MARKET NEWS</div>' +
        (s.events.length ? s.events.slice(0, 6).map(function (e) { return '<p style="margin:2px 0;font-size:13px">' + esc(e.text) + '</p>'; }).join("") : '<p class="muted">Nothing yet.</p>') +
        '<button class="btn small" id="market-refresh" style="margin-top:8px">Look around again</button>' +
      '</div></div></div>';

    stage.querySelectorAll("[data-mtab]").forEach(function (b) { b.onclick = function () { marketTab = b.dataset.mtab; renderMarket(); }; });
    stage.querySelectorAll("[data-buy-listing]").forEach(function (b) {
      b.onclick = function () {
        var r = GS.buyListing(b.dataset.buyListing);
        if (!r.ok) { toast(r.error, "bad"); sfx("bad"); renderMarket(); return; }
        sfx("coin"); toast("Bought <b>" + esc(r.item.name) + "</b> from " + esc(r.seller) + " for " + fmt(r.price) + " drachma.", "good");
        renderMarket();
      };
    });
    var listBtn = stage.querySelector("#list-btn");
    if (listBtn) {
      var sel = stage.querySelector("#list-item"), price = stage.querySelector("#list-price");
      function suggest() { if (sel.value) price.value = GS.item(sel.value).value || 50; }
      sel.onchange = suggest; suggest();
      listBtn.onclick = function () {
        var r = GS.listItem(sel.value, price.value);
        if (!r.ok) { toast(r.error, "bad"); return; }
        sfx("coin"); toast("Listed on your stall!", "good"); renderMarket();
      };
    }
    stage.querySelectorAll("[data-cancel]").forEach(function (b) { b.onclick = function () { GS.cancelListing(b.dataset.cancel); renderMarket(); }; });
    stage.querySelectorAll("[data-accept]").forEach(function (b) {
      b.onclick = function () { var r = GS.respondOffer(b.dataset.accept, true); toast(r.ok ? r.text : r.error, r.ok ? "good" : "bad"); if (r.ok) sfx("coin"); renderMarket(); };
    });
    stage.querySelectorAll("[data-decline]").forEach(function (b) { b.onclick = function () { GS.respondOffer(b.dataset.decline, false); renderMarket(); }; });
    stage.querySelector("#market-refresh").onclick = function () { GS.marketTick(true); renderMarket(); };
  }

  // ------------------------------------------------------------ background simulation + events
  setInterval(function () {
    GS.marketTick();
    GS.takeEvents().forEach(function (e) { toast(esc(e.text), e.kind === "sale" ? "sale" : ""); if (e.kind === "sale") sfx("coin"); });
    if (current === "market" && !modalRoot.children.length) {
      // refresh market view only if the user isn't typing a price
      var ae = document.activeElement;
      if (!(ae && (ae.tagName === "INPUT" || ae.tagName === "SELECT") && stage.contains(ae))) renderMarket();
    }
  }, 20000);
  GS.marketTick();

  // ------------------------------------------------------------ boot
  var initial = (location.hash || "").replace("#", "");
  go(["hub", "plinko", "tents", "shop", "market", "profile"].indexOf(initial) >= 0 ? initial : "hub");
  if (!GS.storageAvailable()) toast("Saving is unavailable in this browser mode; progress lasts for this session only.", "bad", 6000);
  window.ParthenonApp = { go: go, openDaily: openDaily, openQuest: openQuest, openMemory: openMemory, openLyre: openLyre };
})();
