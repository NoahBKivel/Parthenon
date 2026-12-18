/* =====================================================================
 * The Parthenon - GameState
 * ---------------------------------------------------------------------
 * The ONE module that owns balances, items, listings and trades.
 * Every screen talks to the economy only through this API. Today the
 * "server" is simulated in the browser and saved to localStorage.
 * To go online later, replace the function bodies with fetch() calls to a
 * real server (which must validate bets, outcomes, prices and trades);
 * the UI keeps calling the same methods.
 * ===================================================================== */
(function (global) {
  "use strict";

  var STORAGE_KEY = "parthenon.save.v1";
  var VERSION = 1;

  // ---------------------------------------------------------------- catalog
  var ITEMS = [
    // togas (always wearing one)
    { id: "toga_white", slot: "toga", name: "White Toga", rarity: "common", value: 0, shop: null, color: "#f4f1ea", starter: true },
    { id: "toga_sky", slot: "toga", name: "Aegean Toga", rarity: "common", value: 220, shop: 250, color: "#8fd0f2" },
    { id: "toga_rose", slot: "toga", name: "Rose Toga", rarity: "common", value: 220, shop: 250, color: "#f4a6c0" },
    { id: "toga_crimson", slot: "toga", name: "Crimson Toga", rarity: "uncommon", value: 420, shop: 480, color: "#d9433f" },
    { id: "toga_olive", slot: "toga", name: "Olive Toga", rarity: "uncommon", value: 380, shop: 450, color: "#9bbf4a" },
    { id: "toga_purple", slot: "toga", name: "Royal Purple Toga", rarity: "rare", value: 950, shop: 1100, color: "#8a4fc4" },
    { id: "toga_gold", slot: "toga", name: "Golden Toga", rarity: "legendary", value: 2400, shop: null, color: "#f2c13d" },
    // belts
    { id: "belt_leather", slot: "belt", name: "Leather Belt", rarity: "common", value: 120, shop: 140, color: "#6b4326", buckle: "#d9a93a" },
    { id: "belt_blue", slot: "belt", name: "Blue Sash", rarity: "common", value: 160, shop: 180, color: "#3b6fc4" },
    { id: "belt_red", slot: "belt", name: "Red Sash", rarity: "common", value: 160, shop: 180, color: "#c8352f" },
    { id: "belt_gold", slot: "belt", name: "Golden Girdle", rarity: "rare", value: 800, shop: 950, color: "#e8b52c", buckle: "#fff1a8" },
    { id: "belt_silver", slot: "belt", name: "Silver Chain Belt", rarity: "rare", value: 700, shop: null, color: "#b9c2cc", buckle: "#eef2f5" },
    // boots
    { id: "sandals", slot: "boots", name: "Leather Sandals", rarity: "common", value: 0, shop: null, color: "#8a5a33", starter: true },
    { id: "boots_brown", slot: "boots", name: "Brown Boots", rarity: "common", value: 150, shop: 170, color: "#8b5a2b" },
    { id: "boots_red", slot: "boots", name: "Red Boots", rarity: "uncommon", value: 360, shop: 420, color: "#c9302c" },
    { id: "boots_blue", slot: "boots", name: "Blue Boots", rarity: "uncommon", value: 360, shop: 420, color: "#3a63c9" },
    { id: "boots_gold", slot: "boots", name: "Golden Boots", rarity: "rare", value: 900, shop: 1050, color: "#e6b12e" },
    { id: "boots_hermes", slot: "boots", name: "Winged Sandals", rarity: "legendary", value: 2200, shop: null, color: "#d8a33a", wings: true },
    // hats
    { id: "laurel", slot: "hat", name: "Laurel Wreath", rarity: "common", value: 260, shop: 300 },
    { id: "hat_straw", slot: "hat", name: "Straw Sun Hat", rarity: "common", value: 200, shop: 230, color: "#e9c66b" },
    { id: "hat_cowboy", slot: "hat", name: "Pink Cowboy Hat", rarity: "uncommon", value: 620, shop: 700, color: "#f08cc0" },
    { id: "helmet", slot: "hat", name: "Spartan Helmet", rarity: "rare", value: 980, shop: 1150, color: "#c58a3a" },
    { id: "hat_party", slot: "hat", name: "Zany Party Hat", rarity: "rare", value: 760, shop: 880, color: "#5cc26a" },
    { id: "crown", slot: "hat", name: "Golden Crown", rarity: "legendary", value: 3000, shop: null, color: "#f2c13d" }
  ];
  var ITEM_MAP = {};
  ITEMS.forEach(function (it) { ITEM_MAP[it.id] = it; });
  var SLOTS = ["hat", "toga", "belt", "boots"];

  // ---------------------------------------------------------------- plinko
  // 12 rows of pegs -> 13 slots. Landing slot follows a binomial distribution
  // when each peg bounce is 50/50 left or right.
  var PLINKO_ROWS = 12;
  var PLINKO_MULTS = [15, 5, 2.5, 1.4, 1.1, 0.7, 0.3, 0.7, 1.1, 1.4, 2.5, 5, 15];
  var RISK_TABLES = {
    low:    [5.6, 2.1, 1.4, 1.1, 1.0, 0.9, 0.7, 0.9, 1.0, 1.1, 1.4, 2.1, 5.6],
    medium: PLINKO_MULTS,
    high:   [58, 12, 4, 1.5, 0.6, 0.3, 0.2, 0.3, 0.6, 1.5, 4, 12, 58]
  };
  function binom(n, k) { var r = 1; for (var i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; }
  function plinkoEV(table) {
    var ev = 0;
    for (var k = 0; k <= PLINKO_ROWS; k++) ev += binom(PLINKO_ROWS, k) / Math.pow(2, PLINKO_ROWS) * table[k];
    return ev;
  }
  var BET_MIN = 5, BET_MAX = 500;

  // ---------------------------------------------------------------- simulated players
  var NPCS = [
    { id: "npc_demo", name: "Demosthenes", look: { toga: "toga_sky", belt: "belt_leather", boots: "boots_brown", hat: "laurel" }, personality: "haggler" },
    { id: "npc_cal", name: "Calliope", look: { toga: "toga_rose", belt: "belt_red", boots: "sandals", hat: "hat_straw" }, personality: "generous" },
    { id: "npc_leon", name: "Leonidas", look: { toga: "toga_crimson", belt: "belt_gold", boots: "boots_red", hat: "helmet" }, personality: "proud" },
    { id: "npc_ari", name: "Ariadne", look: { toga: "toga_purple", belt: null, boots: "boots_blue", hat: "hat_cowboy" }, personality: "collector" },
    { id: "npc_soc", name: "Socrates", look: { toga: "toga_olive", belt: "belt_blue", boots: "sandals", hat: null }, personality: "careful" }
  ];

  var QUEST_POOL = [
    { id: "q_plinko3", giver: "Zeus", text: "Drop the ball in Plinko 3 times. The fates want to see some bouncing!", type: "plinko_plays", target: 3, reward: 120, xp: 30 },
    { id: "q_ostraka", giver: "Old potter", text: "I hid 3 painted ostraka around the agora. Find them for me, will you?", type: "ostraka", target: 3, reward: 150, xp: 35 },
    { id: "q_memory", giver: "Oracle of Delphi", text: "Prove your memory at the Oracle Stones and finish a game.", type: "memory_wins", target: 1, reward: 140, xp: 30 },
    { id: "q_list", giver: "Demosthenes", text: "Open your own stall! List any cosmetic for sale in the Agora Market.", type: "listings", target: 1, reward: 100, xp: 25 },
    { id: "q_lyre", giver: "Apollo's muse", text: "Play the Lyre of Apollo and score at least 3 perfect notes.", type: "lyre_perfect", target: 3, reward: 130, xp: 30 },
    { id: "q_edge", giver: "Zeus", text: "Strike the edge! Land a Plinko ball on a 5x slot or better.", type: "plinko_big", target: 1, reward: 200, xp: 45 },
    { id: "q_hat", giver: "Calliope", text: "A citizen should have style. Wear any hat for me.", type: "wear_hat", target: 1, reward: 90, xp: 20 },
    { id: "q_buy", giver: "Ariadne", text: "Support the market: buy any item from another player's stall.", type: "market_buys", target: 1, reward: 110, xp: 25 }
  ];

  var OSTRAKA_SPOTS = ["temple", "cart", "grove", "coins", "stall", "tents", "well", "steps"];
  var FIND_SPOTS = ["bush", "column", "barrel", "rock", "flowers"];

  // ---------------------------------------------------------------- helpers
  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function yesterdayKey() { var d = new Date(); d.setDate(d.getDate() - 1); return todayKey(d); }
  function uid(prefix) { return prefix + "_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 1e6).toString(36); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function xpForLevel(level) { return 100 + (level - 1) * 60; }

  function freshState() {
    var s = {
      version: VERSION,
      created: Date.now(),
      player: {
        name: "Player 1",
        drachma: 1000,
        level: 1,
        xp: 0,
        inventory: {},
        equipped: { toga: "toga_white", belt: null, boots: "sandals", hat: null }
      },
      daily: { lastClaim: null, streak: 0 },
      quest: null,
      questsDone: 0,
      ostraka: { date: null, spots: [] },
      finds: { date: null, taken: [] },
      side: { date: null, memory: 0, lyre: 0 },
      market: { listings: [], lastTick: Date.now(), nextId: 1 },
      offers: [],
      stats: { plinkoPlays: 0, plinkoWagered: 0, plinkoReturned: 0, biggestWin: 0, memoryWins: 0, lyreBest: 0, itemsFound: 0, trades: 0 },
      ledger: [],
      events: []
    };
    s.player.inventory["toga_white"] = 1;
    s.player.inventory["sandals"] = 1;
    seedMarket(s);
    assignQuest(s, null);
    return s;
  }

  function seedMarket(s) {
    var seeds = [
      ["npc_demo", "belt_leather", 125], ["npc_cal", "toga_rose", 230], ["npc_leon", "boots_red", 340],
      ["npc_ari", "hat_cowboy", 560], ["npc_soc", "laurel", 280], ["npc_demo", "boots_brown", 140],
      ["npc_cal", "belt_blue", 150], ["npc_leon", "toga_crimson", 470], ["npc_ari", "boots_hermes", 2600],
      ["npc_soc", "belt_silver", 640], ["npc_ari", "toga_gold", 2900]
    ];
    seeds.forEach(function (sd) {
      s.market.listings.push({ id: "L" + (s.market.nextId++), sellerId: sd[0], seller: npcName(sd[0]), itemId: sd[1], price: sd[2], listedAt: Date.now(), mine: false });
    });
  }
  function npcName(id) { for (var i = 0; i < NPCS.length; i++) if (NPCS[i].id === id) return NPCS[i].name; return "Citizen"; }

  function assignQuest(s, avoidId) {
    var q;
    if (avoidId) {
      // "Ask for another quest" cycles through the pool so every quest comes around
      var idx = 0;
      QUEST_POOL.forEach(function (x, i) { if (x.id === avoidId) idx = i; });
      q = QUEST_POOL[(idx + 1) % QUEST_POOL.length];
    } else {
      q = pick(QUEST_POOL);
    }
    s.quest = { id: q.id, progress: 0, acceptedAt: Date.now(), baseline: questBaseline(s, q) };
  }
  function questBaseline(s, q) {
    if (q.type === "plinko_plays") return s.stats.plinkoPlays;
    if (q.type === "memory_wins") return s.stats.memoryWins;
    return 0;
  }
  function questDef(id) { for (var i = 0; i < QUEST_POOL.length; i++) if (QUEST_POOL[i].id === id) return QUEST_POOL[i]; return null; }

  // ---------------------------------------------------------------- storage
  var storageOK = true;
  function load() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || s.version !== VERSION || !s.player) return null;
      return s;
    } catch (e) { storageOK = false; return null; }
  }
  var state = load() || freshState();
  var listeners = [];

  function save() {
    try { global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { storageOK = false; }
  }
  function emit(evt) {
    save();
    listeners.forEach(function (fn) { try { fn(evt || {}, state); } catch (e) { setTimeout(function () { throw e; }, 0); } });
  }
  function log(kind, amount, note) {
    state.ledger.unshift({ t: Date.now(), kind: kind, amount: amount, note: note, balance: state.player.drachma });
    if (state.ledger.length > 40) state.ledger.length = 40;
  }
  function pushEvent(text, kind) {
    state.events.unshift({ id: uid("ev"), t: Date.now(), text: text, kind: kind || "info", seen: false });
    if (state.events.length > 20) state.events.length = 20;
  }

  function addXp(n) {
    var p = state.player;
    p.xp += n;
    var ups = 0;
    while (p.xp >= xpForLevel(p.level)) { p.xp -= xpForLevel(p.level); p.level++; ups++; }
    return ups;
  }
  function credit(n, kind, note) { state.player.drachma += n; log(kind, n, note); }
  function debit(n, kind, note) { state.player.drachma -= n; log(kind, -n, note); }

  function refreshDailyScopes() {
    var t = todayKey();
    if (state.ostraka.date !== t) state.ostraka = { date: t, spots: [] };
    if (state.finds.date !== t) state.finds = { date: t, taken: [] };
    if (state.side.date !== t) state.side = { date: t, memory: 0, lyre: 0 };
  }

  // Count of an item that is free to sell/trade (owned minus equipped minus listed)
  function listedCount(itemId) {
    return state.market.listings.filter(function (l) { return l.mine && l.itemId === itemId; }).length;
  }
  function equippedCount(itemId) {
    var eq = state.player.equipped, n = 0;
    SLOTS.forEach(function (sl) { if (eq[sl] === itemId) n++; });
    return n;
  }
  function availableCount(itemId) {
    return (state.player.inventory[itemId] || 0) - equippedCount(itemId) - listedCount(itemId);
  }
  function addItem(itemId, n) { state.player.inventory[itemId] = (state.player.inventory[itemId] || 0) + (n || 1); }
  function removeItem(itemId, n) {
    state.player.inventory[itemId] = (state.player.inventory[itemId] || 0) - (n || 1);
    if (state.player.inventory[itemId] <= 0) delete state.player.inventory[itemId];
  }

  // ---------------------------------------------------------------- quest progress
  function questProgress() {
    if (!state.quest) return 0;
    var q = questDef(state.quest.id); if (!q) return 0;
    var p = state.player;
    switch (q.type) {
      case "plinko_plays": return state.stats.plinkoPlays - (state.quest.baseline || 0);
      case "memory_wins": return state.stats.memoryWins - (state.quest.baseline || 0);
      case "ostraka": return state.ostraka.spots.length;
      case "listings": return state.quest.progress || 0;
      case "lyre_perfect": return state.quest.progress || 0;
      case "plinko_big": return state.quest.progress || 0;
      case "market_buys": return state.quest.progress || 0;
      case "wear_hat": return p.equipped.hat ? 1 : 0;
    }
    return 0;
  }
  function bumpQuest(type, n) {
    if (!state.quest) return;
    var q = questDef(state.quest.id);
    if (q && q.type === type) state.quest.progress = (state.quest.progress || 0) + (n || 1);
  }

  // ---------------------------------------------------------------- simulated market behaviour
  // Other "players" are local simulations: they restock stalls, buy your listings
  // and send trade offers. A real server would run this logic centrally.
  function marketTick(force) {
    refreshDailyScopes();
    var now = Date.now();
    var elapsed = now - (state.market.lastTick || now);
    var changed = false;
    // chance grows with time away; capped
    var steps = force ? 1 : Math.min(12, Math.floor(elapsed / 20000));
    for (var i = 0; i < steps; i++) {
      // NPC buyers consider the player's listings
      state.market.listings.slice().forEach(function (l) {
        if (!l.mine) return;
        var it = ITEM_MAP[l.itemId]; if (!it) return;
        var ratio = l.price / Math.max(1, it.value);
        var chance = ratio <= 0.85 ? 0.6 : ratio <= 1.0 ? 0.42 : ratio <= 1.2 ? 0.2 : ratio <= 1.5 ? 0.07 : 0.01;
        if (Math.random() < chance) {
          var buyer = pick(NPCS).name;
          state.market.listings = state.market.listings.filter(function (x) { return x.id !== l.id; });
          removeItem(l.itemId, 1);
          credit(l.price, "sale", buyer + " bought your " + it.name);
          state.stats.trades++;
          pushEvent(buyer + " bought your " + it.name + " for " + l.price + " drachma!", "sale");
          changed = true;
        }
      });
      // NPC stall restock
      var npcListings = state.market.listings.filter(function (l) { return !l.mine; });
      if (npcListings.length < 9 && Math.random() < 0.7) {
        var sellable = ITEMS.filter(function (it) { return !it.starter; });
        var item = pick(sellable);
        var npc = pick(NPCS);
        var price = Math.max(5, Math.round(item.value * rand(0.8, 1.3) / 5) * 5);
        state.market.listings.push({ id: "L" + (state.market.nextId++), sellerId: npc.id, seller: npc.name, itemId: item.id, price: price, listedAt: now, mine: false });
        changed = true;
      }
      // occasionally an NPC "buys" another NPC listing (churn)
      if (npcListings.length > 6 && Math.random() < 0.3) {
        var victim = pick(npcListings);
        state.market.listings = state.market.listings.filter(function (x) { return x.id !== victim.id; });
        changed = true;
      }
      // trade offers
      var pending = state.offers.filter(function (o) { return o.status === "pending"; });
      if (pending.length < 2 && Math.random() < 0.35) {
        var offer = makeOffer();
        if (offer) { state.offers.unshift(offer); changed = true; pushEvent(offer.from + " sent you a trade offer.", "offer"); }
      }
    }
    state.market.lastTick = now;
    if (changed) emit({ type: "market" });
    return changed;
  }
  function makeOffer() {
    var owned = Object.keys(state.player.inventory).filter(function (id) { return ITEM_MAP[id] && availableCount(id) > 0 && !ITEM_MAP[id].starter; });
    var npc = pick(NPCS);
    if (owned.length && Math.random() < 0.6) {
      // NPC offers drachma for one of your spare items
      var id = pick(owned), it = ITEM_MAP[id];
      var price = Math.max(5, Math.round(it.value * rand(0.85, 1.3) / 5) * 5);
      return { id: uid("of"), from: npc.name, fromId: npc.id, kind: "buy", wantItem: id, drachma: price, status: "pending", t: Date.now() };
    }
    // NPC offers one of their items for drachma
    var pool = ITEMS.filter(function (it) { return !it.starter && it.value <= state.player.drachma * 1.2; });
    if (!pool.length) return null;
    var itm = pick(pool);
    return { id: uid("of"), from: npc.name, fromId: npc.id, kind: "sell", giveItem: itm.id, drachma: Math.max(5, Math.round(itm.value * rand(0.75, 1.1) / 5) * 5), status: "pending", t: Date.now() };
  }

  // ---------------------------------------------------------------- public API
  var api = {
    STORAGE_KEY: STORAGE_KEY,
    items: ITEMS,
    item: function (id) { return ITEM_MAP[id] || null; },
    slots: SLOTS,
    npcs: NPCS,
    plinko: {
      rows: PLINKO_ROWS,
      tables: RISK_TABLES,
      betMin: BET_MIN,
      betMax: BET_MAX,
      expectedReturn: function (risk) { return plinkoEV(RISK_TABLES[risk] || PLINKO_MULTS); }
    },
    sideLimits: { memory: 3, lyre: 3 },

    getState: function () { return clone(state); },
    storageAvailable: function () { return storageOK; },
    subscribe: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    todayKey: todayKey,
    xpForLevel: xpForLevel,
    vipLevel: function () { return Math.min(10, 1 + Math.floor((state.player.level - 1) / 2)); },

    setName: function (name) {
      name = String(name || "").trim().slice(0, 16);
      if (!name) return { ok: false, error: "Name cannot be empty." };
      state.player.name = name; emit({ type: "name" });
      return { ok: true };
    },

    // ----- inventory / cosmetics
    owned: function (id) { return (state.player.inventory[id] || 0) > 0; },
    availableCount: availableCount,
    buyFromShop: function (id) {
      var it = ITEM_MAP[id];
      if (!it || !it.shop) return { ok: false, error: "Not sold here." };
      if (state.player.drachma < it.shop) return { ok: false, error: "Not enough drachma." };
      debit(it.shop, "shop", "Bought " + it.name + " from Zeus's Zany Accessories");
      addItem(id, 1);
      addXp(5);
      emit({ type: "buy", itemId: id });
      return { ok: true, item: it };
    },
    equip: function (id) {
      var it = ITEM_MAP[id];
      if (!it) return { ok: false, error: "Unknown item." };
      if (!api.owned(id)) return { ok: false, error: "You don't own that yet." };
      if (listedCount(id) > 0 && (state.player.inventory[id] || 0) - listedCount(id) < 1) return { ok: false, error: "That item is listed for sale." };
      state.player.equipped[it.slot] = id;
      emit({ type: "equip", itemId: id });
      return { ok: true };
    },
    unequip: function (slot) {
      if (slot === "toga") state.player.equipped.toga = "toga_white";
      else if (slot === "boots") state.player.equipped.boots = "sandals";
      else if (slot === "belt" || slot === "hat") state.player.equipped[slot] = null;
      emit({ type: "equip" });
      return { ok: true };
    },

    // ----- daily reward
    dailyStatus: function () {
      var t = todayKey();
      var claimed = state.daily.lastClaim === t;
      var streak = state.daily.streak;
      var nextStreak = claimed ? streak : (state.daily.lastClaim === yesterdayKey() ? streak + 1 : 1);
      return { claimed: claimed, streak: streak, nextStreak: nextStreak, reward: dailyReward(nextStreak) };
    },
    claimDaily: function () {
      var st = api.dailyStatus();
      if (st.claimed) return { ok: false, error: "Already claimed today. Come back tomorrow!" };
      state.daily.streak = st.nextStreak;
      state.daily.lastClaim = todayKey();
      credit(st.reward, "daily", "Daily reward (day " + st.nextStreak + " streak)");
      var ups = addXp(20);
      emit({ type: "daily" });
      return { ok: true, reward: st.reward, streak: st.nextStreak, levelUps: ups };
    },

    // ----- Plinko (outcome decided here, animation only replays it)
    plinkoDrop: function (bet, risk) {
      bet = Math.floor(Number(bet));
      risk = RISK_TABLES[risk] ? risk : "medium";
      if (!(bet >= BET_MIN)) return { ok: false, error: "Minimum bet is " + BET_MIN + " drachma." };
      if (bet > BET_MAX) return { ok: false, error: "Maximum bet is " + BET_MAX + " drachma." };
      if (bet > state.player.drachma) return { ok: false, error: "Not enough drachma." };
      var path = [], rights = 0;
      for (var r = 0; r < PLINKO_ROWS; r++) { var right = Math.random() < 0.5 ? 1 : 0; path.push(right); rights += right; }
      var mult = RISK_TABLES[risk][rights];
      var payout = Math.floor(bet * mult);
      debit(bet, "plinko", "Plinko bet");
      if (payout > 0) credit(payout, "plinko", "Plinko win " + mult + "x");
      state.stats.plinkoPlays++;
      state.stats.plinkoWagered += bet;
      state.stats.plinkoReturned += payout;
      if (payout - bet > state.stats.biggestWin) state.stats.biggestWin = payout - bet;
      if (mult >= 5) bumpQuest("plinko_big", 1);
      var ups = addXp(3);
      emit({ type: "plinko" });
      return { ok: true, bet: bet, risk: risk, path: path, slot: rights, multiplier: mult, payout: payout, net: payout - bet, levelUps: ups, balance: state.player.drachma };
    },

    // ----- side games
    sideStatus: function () { refreshDailyScopes(); return { memory: state.side.memory, lyre: state.side.lyre, memoryLeft: Math.max(0, 3 - state.side.memory), lyreLeft: Math.max(0, 3 - state.side.lyre) }; },
    startSideGame: function (game) {
      refreshDailyScopes();
      if (game !== "memory" && game !== "lyre") return { ok: false };
      if (state.side[game] >= 3) return { ok: false, error: "You've played all 3 rounds today. Come back tomorrow!" };
      state.side[game]++;
      emit({ type: "side" });
      return { ok: true, left: 3 - state.side[game] };
    },
    finishMemory: function (moves, seconds) {
      var reward = Math.max(20, 110 - Math.max(0, moves - 8) * 6);
      reward = Math.round(reward);
      credit(reward, "game", "Oracle Stones (" + moves + " moves)");
      state.stats.memoryWins++;
      var ups = addXp(12);
      emit({ type: "side" });
      return { ok: true, reward: reward, levelUps: ups };
    },
    finishLyre: function (perfects, goods) {
      var reward = perfects * 15 + goods * 6;
      credit(reward, "game", "Lyre of Apollo (" + perfects + " perfect)");
      if (perfects > state.stats.lyreBest) state.stats.lyreBest = perfects;
      bumpQuest("lyre_perfect", perfects);
      var ups = addXp(10);
      emit({ type: "side" });
      return { ok: true, reward: reward, levelUps: ups };
    },

    // ----- exploring
    exploreStatus: function () {
      refreshDailyScopes();
      var q = state.quest ? questDef(state.quest.id) : null;
      return {
        ostrakaActive: !!(q && q.type === "ostraka"),
        ostrakaFound: state.ostraka.spots.slice(),
        findsTaken: state.finds.taken.slice(),
        ostrakaSpots: OSTRAKA_SPOTS.slice(),
        findSpots: FIND_SPOTS.slice()
      };
    },
    findOstrakon: function (spot) {
      refreshDailyScopes();
      if (state.ostraka.spots.indexOf(spot) >= 0) return { ok: false };
      state.ostraka.spots.push(spot);
      credit(10, "find", "Found a painted ostrakon");
      emit({ type: "find" });
      return { ok: true, count: state.ostraka.spots.length };
    },
    findHidden: function (spot) {
      refreshDailyScopes();
      if (state.finds.taken.indexOf(spot) >= 0) return { ok: false };
      state.finds.taken.push(spot);
      var reward = Math.round(rand(12, 45));
      credit(reward, "find", "Found hidden drachma");
      state.stats.itemsFound++;
      addXp(2);
      emit({ type: "find" });
      return { ok: true, reward: reward };
    },

    // ----- quests
    questStatus: function () {
      if (!state.quest) assignQuest(state, null);
      var q = questDef(state.quest.id);
      var prog = Math.min(q.target, questProgress());
      return { def: clone(q), progress: prog, complete: prog >= q.target, done: state.questsDone };
    },
    claimQuest: function () {
      var st = api.questStatus();
      if (!st.complete) return { ok: false, error: "Quest not finished yet." };
      credit(st.def.reward, "quest", "Quest from " + st.def.giver);
      var ups = addXp(st.def.xp);
      state.questsDone++;
      assignQuest(state, st.def.id);
      emit({ type: "quest" });
      return { ok: true, reward: st.def.reward, levelUps: ups };
    },
    skipQuest: function () { var old = state.quest && state.quest.id; assignQuest(state, old); emit({ type: "quest" }); return api.questStatus(); },

    // ----- agora market
    marketTick: marketTick,
    listings: function () { return clone(state.market.listings); },
    listItem: function (itemId, price) {
      price = Math.floor(Number(price));
      var it = ITEM_MAP[itemId];
      if (!it) return { ok: false, error: "Unknown item." };
      if (!(price >= 1)) return { ok: false, error: "Set a price of at least 1 drachma." };
      if (price > 99999) return { ok: false, error: "Price too high." };
      if (availableCount(itemId) < 1) return { ok: false, error: "You have no spare " + it.name + ". Unequip it or unlist it first." };
      if (state.market.listings.filter(function (l) { return l.mine; }).length >= 6) return { ok: false, error: "Your stall can hold 6 listings." };
      state.market.listings.push({ id: "L" + (state.market.nextId++), sellerId: "me", seller: state.player.name, itemId: itemId, price: price, listedAt: Date.now(), mine: true });
      bumpQuest("listings", 1);
      emit({ type: "market" });
      return { ok: true };
    },
    cancelListing: function (listingId) {
      var l = state.market.listings.filter(function (x) { return x.id === listingId && x.mine; })[0];
      if (!l) return { ok: false, error: "Listing not found." };
      state.market.listings = state.market.listings.filter(function (x) { return x.id !== listingId; });
      emit({ type: "market" });
      return { ok: true };
    },
    buyListing: function (listingId) {
      var l = state.market.listings.filter(function (x) { return x.id === listingId; })[0];
      if (!l) return { ok: false, error: "That item was already sold." };
      if (l.mine) return { ok: false, error: "That's your own listing." };
      if (state.player.drachma < l.price) return { ok: false, error: "Not enough drachma." };
      var it = ITEM_MAP[l.itemId];
      debit(l.price, "market", "Bought " + it.name + " from " + l.seller);
      addItem(l.itemId, 1);
      state.market.listings = state.market.listings.filter(function (x) { return x.id !== listingId; });
      state.stats.trades++;
      bumpQuest("market_buys", 1);
      addXp(4);
      emit({ type: "market" });
      return { ok: true, item: it, price: l.price, seller: l.seller };
    },
    offers: function () { return clone(state.offers.filter(function (o) { return o.status === "pending"; })); },
    respondOffer: function (offerId, accept) {
      var o = state.offers.filter(function (x) { return x.id === offerId && x.status === "pending"; })[0];
      if (!o) return { ok: false, error: "Offer no longer available." };
      if (!accept) { o.status = "declined"; emit({ type: "offer" }); return { ok: true, declined: true }; }
      if (o.kind === "buy") {
        if (availableCount(o.wantItem) < 1) return { ok: false, error: "You no longer have a spare one of those." };
        removeItem(o.wantItem, 1);
        credit(o.drachma, "trade", o.from + " bought your " + ITEM_MAP[o.wantItem].name);
        o.status = "accepted"; state.stats.trades++;
        emit({ type: "offer" });
        return { ok: true, text: "Sold " + ITEM_MAP[o.wantItem].name + " to " + o.from + " for " + o.drachma + " drachma." };
      } else {
        if (state.player.drachma < o.drachma) return { ok: false, error: "Not enough drachma." };
        debit(o.drachma, "trade", "Bought " + ITEM_MAP[o.giveItem].name + " from " + o.from);
        addItem(o.giveItem, 1);
        o.status = "accepted"; state.stats.trades++;
        emit({ type: "offer" });
        return { ok: true, text: "Bought " + ITEM_MAP[o.giveItem].name + " from " + o.from + " for " + o.drachma + " drachma." };
      }
    },
    takeEvents: function () {
      var unseen = state.events.filter(function (e) { return !e.seen; });
      unseen.forEach(function (e) { e.seen = true; });
      if (unseen.length) save();
      return clone(unseen);
    },

    resetAll: function () { state = freshState(); emit({ type: "reset" }); }
  };

  function dailyReward(streak) { return 150 + Math.min(Math.max(streak, 1) - 1, 6) * 50; }

  refreshDailyScopes();
  global.GameState = api;
})(window);
