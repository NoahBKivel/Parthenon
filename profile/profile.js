/* profile/profile.js - the Player Account panel: avatar, name, VIP level, cosmetics, stats, ledger. */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  function lockSvg() { return '<svg class="lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="12" rx="2" fill="#f0c23a" stroke="#1d1712" stroke-width="2.5"/><path d="M8 10 V7 a4 4 0 0 1 8 0 V10" fill="none" stroke="#1d1712" stroke-width="2.5"/></svg>'; }
  var profileTab = "all";
  function renderProfile(stage, app) {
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
        '<div><div class="pname"><span id="pname">' + app.esc(p.name) + '</span><button class="btn small" id="rename">Rename</button></div>' +
          '<div class="vip-pill">VIP: ' + GS.vipLevel() + '</div>' +
          '<div class="balance-row"><div class="balance-box">' + Art.coin() + app.fmt(p.drachma) + '</div><button class="plus-btn" data-nav="market" title="Visit the Agora Market">+</button></div>' +
          '<div class="level-line">Level <b>' + p.level + '</b> &middot; XP ' + p.xp + ' / ' + need + ' &middot; Collection ' + ownedCount + ' / ' + GS.items.length +
          '<div class="progress"><span style="width:' + Math.round(100 * p.xp / need) + '%"></span></div></div>' +
          '<p class="muted" style="margin-top:8px">Wearing: ' + ["hat", "toga", "belt", "boots"].map(function (sl) { return p.equipped[sl] ? app.esc(GS.item(p.equipped[sl]).name) : "no " + sl; }).join(", ") + '</p></div>' +
        '<div class="collection"><h3>YOUR COSMETICS</h3>' +
          '<div class="tabs" style="justify-content:center">' + tabs.map(function (t) { return '<button class="tab' + (profileTab === t ? " active" : "") + '" data-ptab="' + t + '">' + (t === "all" ? "All" : t.charAt(0).toUpperCase() + t.slice(1) + "s") + '</button>'; }).join("") + '</div>' +
          '<div class="item-grid">' + items.map(function (it) {
            var owned = (p.inventory[it.id] || 0) > 0;
            var equipped = p.equipped[it.slot] === it.id;
            return '<div class="item-card' + (owned ? "" : " locked") + (equipped ? " equipped" : "") + '" data-item="' + it.id + '" title="' + (owned ? "Click to wear" : "Locked: find it in the shop or market") + '">' +
              (owned ? "" : lockSvg()) + Art.itemIcon(it.id) + '<div class="iname">' + app.esc(it.name) + '</div>' +
              (equipped ? '<span class="tag">Equipped</span>' : owned ? '<span class="tag">Owned' + (p.inventory[it.id] > 1 ? " x" + p.inventory[it.id] : "") + '</span>' : '<span class="tag">Locked</span>') + '</div>';
          }).join("") + '</div><p class="equip-hint">Click an owned item to wear it. Locked items can be bought at Zeus\'s Zany Accessories or from other players in the Agora Market.</p></div>' +
        '<div class="stats-grid">' +
          '<div class="stat-box"><b>' + s.stats.plinkoPlays + '</b><span>Plinko drops</span></div>' +
          '<div class="stat-box"><b>' + app.fmt(s.stats.biggestWin) + '</b><span>Biggest Plinko profit</span></div>' +
          '<div class="stat-box"><b>' + s.stats.memoryWins + '</b><span>Oracle Stones solved</span></div>' +
          '<div class="stat-box"><b>' + s.questsDone + '</b><span>Quests completed</span></div>' +
          '<div class="stat-box"><b>' + s.stats.trades + '</b><span>Market trades</span></div>' +
          '<div class="stat-box"><b>' + s.daily.streak + '</b><span>Daily streak</span></div></div>' +
        '<div class="ledger"><h3 style="font-family:var(--display);font-weight:normal;margin:4px 0">DRACHMA LEDGER</h3>' +
          (s.ledger.length ? '<table>' + s.ledger.slice(0, 10).map(function (l) { return '<tr><td>' + app.esc(l.note) + '</td><td class="amt ' + (l.amount >= 0 ? "pos" : "neg") + '">' + (l.amount >= 0 ? "+" : "") + app.fmt(l.amount) + '</td><td class="amt">' + app.fmt(l.balance) + '</td></tr>'; }).join("") + '</table>' : '<p class="muted">No transactions yet.</p>') + '</div>' +
        '<div class="account-actions"><button class="btn primary" data-nav="hub">BACK TO AGORA</button><button class="btn blue" data-nav="shop">SHOP</button><button class="btn gold" data-nav="market">MARKET</button><button class="btn small danger" id="reset-save">Reset progress</button></div>' +
      '</div></div></div>';
    stage.querySelectorAll("[data-ptab]").forEach(function (b) { b.onclick = function () { profileTab = b.dataset.ptab; renderProfile(stage, app); }; });
    stage.querySelectorAll(".collection [data-item]").forEach(function (c) {
      c.onclick = function () {
        var id = c.dataset.item;
        if (!GS.owned(id)) { app.toast("Locked! Buy it at the shop or market.", "bad", 2000); return; }
        var it = GS.item(id);
        if (GS.getState().player.equipped[it.slot] === id) { if (it.slot === "hat" || it.slot === "belt") GS.unequip(it.slot); }
        else { var r = GS.equip(id); if (!r.ok) { app.toast(r.error, "bad"); return; } }
        app.sfx("click"); renderProfile(stage, app);
      };
    });
    stage.querySelectorAll("[data-unequip]").forEach(function (b) { b.onclick = function () { GS.unequip(b.dataset.unequip); renderProfile(stage, app); }; });
    stage.querySelector("#rename").onclick = function () {
      var span = stage.querySelector("#pname");
      var input = document.createElement("input"); input.value = GS.getState().player.name; input.maxLength = 16;
      span.replaceWith(input); input.focus(); input.select();
      function done() { var r = GS.setName(input.value); if (!r.ok) app.toast(r.error, "bad"); renderProfile(stage, app); }
      input.onblur = done; input.onkeydown = function (e) { if (e.key === "Enter") input.blur(); };
    };
    stage.querySelector("#reset-save").onclick = function () {
      var m = app.openModal("RESET PROGRESS", '<div class="center"><p>Erase your save and start over with 1,000 drachma?</p><button class="btn danger" id="confirm-reset">Yes, reset</button> <button class="btn" id="cancel-reset">Cancel</button></div>');
      m.querySelector("#confirm-reset").onclick = function () { GS.resetAll(); app.closeModal(); renderProfile(stage, app); };
      m.querySelector("#cancel-reset").onclick = app.closeModal;
    };
  }

  P.registerScreen({
    id: "profile",
    name: "Player Account",
    render: function (stage, app) { renderProfile(stage, app); }
  });
})();
