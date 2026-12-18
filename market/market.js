/* market/market.js - the Agora Market: browse stalls, run your own stall, trade offers.
   Simulated citizens and stall contents live in data/npcs.js; rules live in core/state.js. */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  var marketTab = "browse";
  function npcLook(id) { var n = GS.npcs.filter(function (x) { return x.id === id; })[0]; return n ? n.look : {}; }
  function renderMarket(stage, app) {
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
              return '<div class="listing"><div class="seller-tag"><span>' + Art.citizenSvg(npcLook(l.sellerId)) + '</span><span class="seller">' + app.esc(l.seller) + '\'s stall</span></div>' +
                Art.itemIcon(l.itemId) + '<div class="iname"><b>' + app.esc(it.name) + '</b></div><div class="rarity ' + it.rarity + '">' + it.rarity + '</div>' +
                '<div class="price">' + Art.coin() + app.fmt(l.price) + '</div><div class="deal' + (ratio > 1.15 ? " high" : "") + '">' + (ratio <= 0.9 ? "Good deal" : ratio > 1.15 ? "Pricey" : "Fair price") + ' &middot; value ~' + it.value + '</div>' +
                '<button class="btn small primary" data-buy-listing="' + l.id + '" style="margin-top:4px">Buy</button></div>';
            }).join("") : '<p class="muted">The stalls are empty right now. Check back soon.</p>') + '</div>'
          : '<div class="stall-row"><label>Item: <select id="list-item">' + (spare.length ? spare.map(function (id) { return '<option value="' + id + '">' + app.esc(GS.item(id).name) + ' (x' + GS.availableCount(id) + ', value ~' + GS.item(id).value + ')</option>'; }).join("") : '<option value="">No spare items</option>') + '</select></label>' +
            '<label>Price: <input id="list-price" type="number" min="1" value="100"></label><button class="btn primary" id="list-btn"' + (spare.length ? "" : " disabled") + '>List for sale</button></div>' +
            '<p class="muted">Only spare items can be listed: unequip an item first to sell it. Buyers are more likely to buy at or below an item\'s value.</p>' +
            '<div class="listing-grid">' + (mine.length ? mine.map(function (l) {
              var it = GS.item(l.itemId);
              return '<div class="listing mine">' + Art.itemIcon(l.itemId) + '<div><b>' + app.esc(it.name) + '</b></div><div class="price">' + Art.coin() + app.fmt(l.price) + '</div><div class="seller">waiting for a buyer</div><button class="btn small" data-cancel="' + l.id + '">Take back</button></div>';
            }).join("") : '<p class="muted">Your stall is empty.</p>') + '</div>') +
      '</div>' +
      '<div class="panel-wood market-side"><div class="panel-label">TRADE OFFERS</div>' +
        (offers.length ? offers.map(function (o) {
          var text = o.kind === "buy"
            ? '<b>' + app.esc(o.from) + '</b> wants to buy your <b>' + app.esc(GS.item(o.wantItem).name) + '</b> for <b>' + app.fmt(o.drachma) + '</b> drachma.'
            : '<b>' + app.esc(o.from) + '</b> offers you a <b>' + app.esc(GS.item(o.giveItem).name) + '</b> for <b>' + app.fmt(o.drachma) + '</b> drachma.';
          return '<div class="offer">' + text + '<div class="row"><button class="btn small primary" data-accept="' + o.id + '">Accept</button><button class="btn small" data-decline="' + o.id + '">Decline</button></div></div>';
        }).join("") : '<p class="muted">No offers right now. Other citizens send offers from time to time while you play.</p>') +
        '<div class="panel-label">MARKET NEWS</div>' +
        (s.events.length ? s.events.slice(0, 6).map(function (e) { return '<p style="margin:2px 0;font-size:13px">' + app.esc(e.text) + '</p>'; }).join("") : '<p class="muted">Nothing yet.</p>') +
        '<button class="btn small" id="market-refresh" style="margin-top:8px">Look around again</button>' +
      '</div></div></div>';

    stage.querySelectorAll("[data-mtab]").forEach(function (b) { b.onclick = function () { marketTab = b.dataset.mtab; renderMarket(stage, app); }; });
    stage.querySelectorAll("[data-buy-listing]").forEach(function (b) {
      b.onclick = function () {
        var r = GS.buyListing(b.dataset.buyListing);
        if (!r.ok) { app.toast(r.error, "bad"); app.sfx("bad"); renderMarket(stage, app); return; }
        app.sfx("coin"); app.toast("Bought <b>" + app.esc(r.item.name) + "</b> from " + app.esc(r.seller) + " for " + app.fmt(r.price) + " drachma.", "good");
        renderMarket(stage, app);
      };
    });
    var listBtn = stage.querySelector("#list-btn");
    if (listBtn) {
      var sel = stage.querySelector("#list-item"), price = stage.querySelector("#list-price");
      function suggest() { if (sel.value) price.value = GS.item(sel.value).value || 50; }
      sel.onchange = suggest; suggest();
      listBtn.onclick = function () {
        var r = GS.listItem(sel.value, price.value);
        if (!r.ok) { app.toast(r.error, "bad"); return; }
        app.sfx("coin"); app.toast("Listed on your stall!", "good"); renderMarket(stage, app);
      };
    }
    stage.querySelectorAll("[data-cancel]").forEach(function (b) { b.onclick = function () { GS.cancelListing(b.dataset.cancel); renderMarket(stage, app); }; });
    stage.querySelectorAll("[data-accept]").forEach(function (b) {
      b.onclick = function () { var r = GS.respondOffer(b.dataset.accept, true); app.toast(r.ok ? r.text : r.error, r.ok ? "good" : "bad"); if (r.ok) app.sfx("coin"); renderMarket(stage, app); };
    });
    stage.querySelectorAll("[data-decline]").forEach(function (b) { b.onclick = function () { GS.respondOffer(b.dataset.decline, false); renderMarket(stage, app); }; });
    stage.querySelector("#market-refresh").onclick = function () { GS.marketTick(true); renderMarket(stage, app); };
  }

  P.registerScreen({
    id: "market",
    name: "Agora Market",
    nav: { label: "Market", order: 5 },
    render: function (stage, app) { renderMarket(stage, app); },
    // called every 20 s by core/boot.js while the market is open (unless the player is typing)
    onBackgroundTick: function (stage, app) { renderMarket(stage, app); }
  });
  P.registerHotspot({ id: "market", label: "Agora Market", x: 840, y: 740, w: 270, h: 230, opens: "market", order: 4 });
  // Simulated other citizens: restock stalls, buy listings, send offers (core/state.js marketTick).
  P.registerBackgroundTask(function () { GS.marketTick(); });
})();
