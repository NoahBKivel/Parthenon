/* =====================================================================
 * core/registry.js - where games, screens, activities and hub hotspots
 * register themselves with the core.
 * ---------------------------------------------------------------------
 * A module registers itself when its script loads. core/app.js (loaded last)
 * then builds the top navigation, the hub hotspots and the Gambling Tents
 * from what was registered, so adding a game or screen never means editing
 * the hub, the navigation or another game.
 * ===================================================================== */
(function (global) {
  "use strict";
  var screens = {}, screenList = [], activities = {}, hotspots = [], hubLayers = [];
  var games = [], comingSoon = [], background = [];

  function addScreen(def) {
    if (!def || !def.id || typeof def.render !== "function") throw new Error("registerScreen needs an id and a render function");
    if (screens[def.id]) throw new Error("Screen already registered: " + def.id);
    if (def.id === "quests") throw new Error('"quests" is reserved for the Quests nav button');
    screens[def.id] = def;
    screenList.push(def);
  }

  global.Parthenon = {
    /* A full screen drawn into the main stage.
       { id, name, render(stage, app) -> optional cleanup function,
         nav: { label, order }        optional top-bar button
         tents: { order, featured, description, art() -> svg }   optional card in the Gambling Tents } */
    registerScreen: function (def) { addScreen(def); if (def.tents) games.push(def); },

    /* A casino game: same as registerScreen, but shown in the Gambling Tents.
       games/plinko/plinko.js is the example. */
    registerGame: function (def) { def.tents = def.tents || {}; addScreen(def); games.push(def); },

    /* An activity or popup that is not a full screen, e.g. the Daily Gift or the Quest Board.
       { id, name, open(app),
         nav: { label, order }   optional top-bar button (opens the hub, then the activity) } */
    registerActivity: function (def) {
      if (!def || !def.id || typeof def.open !== "function") throw new Error("registerActivity needs an id and an open function");
      if (activities[def.id]) throw new Error("Activity already registered: " + def.id);
      activities[def.id] = def;
    },

    /* A clickable area on the hub map, in 1600x900 scene coordinates.
       { id, label, x, y, w, h, order, opens: "<screen or activity id>" }  or  { ..., onClick(app) } */
    registerHotspot: function (def) { hotspots.push(def); },

    /* Something drawn on top of the hub map, e.g. hidden sparkles or the quest tracker.
       fn(hubEl, app) is called each time the hub overlay refreshes. */
    registerHubLayer: function (fn) { hubLayers.push(fn); },

    /* A placeholder card in the Gambling Tents for a game that is not built yet.
       { id, name, order, art() -> svg }. Delete it when the real game registers. */
    registerComingSoon: function (def) { comingSoon.push(def); },

    /* Called every 20 seconds while the game is open (used by the simulated market). */
    registerBackgroundTask: function (fn) { background.push(fn); },

    screens: screens,
    screenList: screenList,
    activities: activities,
    hotspots: function () { return hotspots.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); },
    hubLayers: hubLayers,
    games: function () { return games.slice().sort(function (a, b) { return ((a.tents && a.tents.order) || 0) - ((b.tents && b.tents.order) || 0); }); },
    comingSoon: function () { return comingSoon.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); },
    backgroundTasks: background,
    navItems: function () {
      return screenList.concat(Object.keys(activities).map(function (k) { return activities[k]; }))
        .filter(function (d) { return d.nav; })
        .sort(function (a, b) { return (a.nav.order || 0) - (b.nav.order || 0); });
    },
  };
})(window);
