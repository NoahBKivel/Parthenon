/* activities/quests.js - the Quest Board popup and the quest tracker on the hub.
   Quest definitions live in data/quests.js; progress and rewards are handled by core/state.js. */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  function openQuest(app) {
    var q = GS.questStatus();
    var giverLook = { "Zeus": null };
    var portrait = q.def.giver === "Zeus"
      ? '<svg viewBox="0 0 120 130"><circle cx="60" cy="62" r="40" fill="#efbf98" stroke="#1d1712" stroke-width="4"/><path d="M22 60 Q20 120 60 118 Q100 120 98 60 Q80 74 60 72 Q40 74 22 60Z" fill="#eef1f4" stroke="#1d1712" stroke-width="4"/><circle cx="45" cy="50" r="5" fill="#1d1712"/><circle cx="75" cy="50" r="5" fill="#1d1712"/><path d="M20 40 Q30 10 60 16 Q90 10 100 40 Q80 26 60 28 Q40 26 20 40Z" fill="#e6eaee" stroke="#1d1712" stroke-width="4"/><path d="M14 44 Q30 14 50 34 M106 44 Q90 14 70 34" stroke="#d9b233" stroke-width="7" fill="none"/></svg>'
      : Art.citizenSvg((GS.npcs.filter(function (n) { return q.def.giver.indexOf(n.name) >= 0; })[0] || GS.npcs[2]).look);
    void giverLook;
    var m = app.openModal("QUEST BOARD",
      '<div class="quest-giver"><div class="portrait">' + portrait + '</div>' +
      '<div class="speech"><b>' + app.esc(q.def.giver) + ' says:</b><br>' + app.esc(q.def.text) + '</div></div>' +
      '<div style="margin-top:14px"><div class="progress"><span style="width:' + Math.round(100 * q.progress / q.def.target) + '%"></span></div>' +
      '<p>Progress: <b>' + q.progress + ' / ' + q.def.target + '</b> &middot; Reward: <b>' + q.def.reward + '</b> drachma + ' + q.def.xp + ' XP &middot; Quests completed: ' + q.done + '</p></div>' +
      (q.def.type === "ostraka" && !q.complete ? '<p class="muted">Look for painted pottery shards around the agora map.</p>' : "") +
      '<div class="center" style="display:flex;gap:10px;justify-content:center"><button class="btn primary big" id="claim-quest" ' + (q.complete ? "" : "disabled") + '>CLAIM REWARD</button>' +
      '<button class="btn" id="skip-quest">Ask for another quest</button></div>');
    m.querySelector("#claim-quest").onclick = function () {
      var r = GS.claimQuest();
      if (!r.ok) { app.toast(r.error, "bad"); return; }
      app.sfx("coin"); app.toast("Quest complete! +" + r.reward + " drachma", "good");
      if (r.levelUps) app.levelUpNotice();
      openQuest(app);
    };
    m.querySelector("#skip-quest").onclick = function () { GS.skipQuest(); openQuest(app); };
  }

  // Quest tracker panel on the hub (also holds the Daily Gift button).
  function questTracker(stage, app) {
    var qt = stage.querySelector("#quest-tracker");
    if (!qt) return;
    var q = GS.questStatus();
    var d = GS.dailyStatus();
    qt.innerHTML = '<h3>Quest from ' + app.esc(q.def.giver) + '</h3><p>' + app.esc(q.def.text) + '</p>' +
      '<div class="progress"><span style="width:' + Math.round(100 * q.progress / q.def.target) + '%"></span></div>' +
      '<p style="margin:4px 0 6px">' + q.progress + ' / ' + q.def.target + (q.complete ? ' - <b>Complete!</b>' : '') + '</p>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn small ' + (q.complete ? "primary" : "") + '" data-open-quest>' + (q.complete ? "Claim reward" : "View quest") + '</button>' +
      '<button class="btn small ' + (d.claimed ? "" : "gold") + '" data-open-daily>' + (d.claimed ? "Daily: claimed" : "Daily gift!") + '</button></div>';
    qt.querySelector("[data-open-quest]").onclick = function () { openQuest(app); };
    qt.querySelector("[data-open-daily]").onclick = function () { app.openActivity("daily"); };
  }

  P.registerActivity({ id: "quests", name: "Quests", open: openQuest, nav: { label: "Quests", order: 6 } });
  P.registerHotspot({ id: "temple", label: "Zeus's Quests", x: 790, y: 230, w: 600, h: 290, opens: "quests", order: 1 });
  P.registerHubLayer(questTracker);
})();
