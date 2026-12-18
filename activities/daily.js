/* activities/daily.js - the Daily Gift (once per calendar day, streak bonus). */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  function openDaily(app) {
    var d = GS.dailyStatus();
    var days = "";
    for (var i = 1; i <= 7; i++) {
      var cls = "";
      if (d.claimed ? i <= d.streak : i < d.nextStreak) cls = "done";
      if (!d.claimed && i === Math.min(d.nextStreak, 7)) cls = "today";
      var dd = window.ParthenonData.daily; var rew = dd.base + Math.min(i - 1, dd.maxSteps) * dd.step;
      days += '<div class="day ' + cls + '">Day ' + i + '<b>' + rew + '</b>' + Art.coin() + '</div>';
    }
    var m = app.openModal("DAILY GIFT",
      '<div class="center"><p>Zeus leaves a gift at the amphora once per day. Keep a streak going for bigger gifts!</p>' +
      '<div class="daily-days">' + days + '</div>' +
      '<div id="daily-msg">' + (d.claimed ? '<p><b>Already claimed today.</b> Current streak: ' + d.streak + ' day' + (d.streak === 1 ? "" : "s") + '. Come back tomorrow!</p>' : '<p>Streak: ' + (d.nextStreak - 1) + ' &rarr; today you get <b>' + d.reward + '</b> drachma.</p>') + '</div>' +
      '<button class="btn primary big" id="claim-daily" ' + (d.claimed ? "disabled" : "") + '>' + (d.claimed ? "CLAIMED" : "CLAIM " + d.reward + " DRACHMA") + '</button></div>');
    m.querySelector("#claim-daily").onclick = function () {
      var r = GS.claimDaily();
      if (!r.ok) { app.toast(r.error, "bad"); return; }
      app.sfx("coin");
      m.querySelector("#daily-msg").innerHTML = '<div class="reward-pop">+' + r.reward + '</div><p>Day ' + r.streak + ' streak! See you tomorrow.</p>';
      var btn = m.querySelector("#claim-daily"); btn.disabled = true; btn.textContent = "CLAIMED";
      m.querySelectorAll(".day").forEach(function (el, idx) { el.classList.remove("today"); if (idx < r.streak) el.classList.add("done"); });
      if (r.levelUps) app.levelUpNotice();
    };
  }

  P.registerActivity({ id: "daily", name: "Daily Gift", open: openDaily });
  P.registerHotspot({ id: "daily", label: "Daily Gift", x: 1300, y: 515, w: 150, h: 130, opens: "daily", order: 5 });
})();
