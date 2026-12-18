/* data/items.js - cosmetic catalog. Content only, no logic.
   slot: hat | toga | belt | boots.  value: rough market value used by the market.
   shop: price at Zeus's Zany Accessories, or null if the shop never sells it.
   starter: owned by every new player. */
window.ParthenonData = window.ParthenonData || {};
ParthenonData.slots = ["hat", "toga", "belt", "boots"];
ParthenonData.items = [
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
