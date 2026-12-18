/* shop/shop.js - Zeus's Zany Accessories: buy cosmetics, try them on in the fitting mirror.
   Item list and prices live in data/items.js. */
(function () {
  "use strict";
  var GS = window.GameState, Art = window.Art, P = window.Parthenon;
  var shopTab = "all";
  function lockSvg() { return '<svg class="lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="12" rx="2" fill="#f0c23a" stroke="#1d1712" stroke-width="2.5"/><path d="M8 10 V7 a4 4 0 0 1 8 0 V10" fill="none" stroke="#1d1712" stroke-width="2.5"/></svg>'; }
  function renderShop(stage, app, previewLook) {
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
        return '<div class="item-card" data-preview="' + it.id + '">' + Art.itemIcon(it.id) + '<div class="iname">' + app.esc(it.name) + '</div><div class="rarity ' + it.rarity + '">' + it.rarity + '</div>' +
          (owned ? '<div style="margin-top:4px"><span class="tag">Owned' + (owned > 1 ? " x" + owned : "") + '</span></div>' : '<div style="margin:4px 0"><span class="price">' + Art.coin() + it.shop + '</span></div><button class="btn small primary" data-buy="' + it.id + '">Buy</button>') + '</div>';
      }).join("") + '</div>' +
      '<p class="fineprint">Some legendary looks are never sold here. Find them in the Agora Market.</p></div></div></div>';
    stage.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { shopTab = b.dataset.tab; renderShop(stage, app); }; });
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
        if (!r.ok) { app.toast(r.error, "bad"); app.sfx("bad"); return; }
        app.sfx("coin");
        var id = b.dataset.buy;
        renderShop(stage, app);
        app.toast("Bought <b>" + app.esc(r.item.name) + "</b>! <button class=\"btn small\" data-equip-now=\"" + id + "\">Wear it</button>", "good", 5000);
      };
    });
  }

  P.registerScreen({
    id: "shop",
    name: "Zeus's Zany Accessories",
    nav: { label: "Shop", order: 4 },
    render: function (stage, app) { renderShop(stage, app); }
  });
  P.registerHotspot({ id: "shop", label: "Zeus's Zany Accessories", x: 470, y: 700, w: 340, h: 250, opens: "shop", order: 3 });

  // "Wear it" button inside the purchase toast
  document.getElementById("toasts").addEventListener("click", function (e) {
    var b = e.target.closest("[data-equip-now]");
    if (b) { var app = window.ParthenonApp; GS.equip(b.dataset.equipNow); app.toast("Equipped!", "good", 1500); b.closest(".toast").remove(); app.refresh(); }
  });
})();
