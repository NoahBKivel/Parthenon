/* data/npcs.js - the simulated citizens who run market stalls and send trade offers,
   plus the stalls the market starts with. Content only, no logic. */
window.ParthenonData = window.ParthenonData || {};
ParthenonData.npcs = [
  { id: "npc_demo", name: "Demosthenes", look: { toga: "toga_sky", belt: "belt_leather", boots: "boots_brown", hat: "laurel" }, personality: "haggler" },
  { id: "npc_cal", name: "Calliope", look: { toga: "toga_rose", belt: "belt_red", boots: "sandals", hat: "hat_straw" }, personality: "generous" },
  { id: "npc_leon", name: "Leonidas", look: { toga: "toga_crimson", belt: "belt_gold", boots: "boots_red", hat: "helmet" }, personality: "proud" },
  { id: "npc_ari", name: "Ariadne", look: { toga: "toga_purple", belt: null, boots: "boots_blue", hat: "hat_cowboy" }, personality: "collector" },
  { id: "npc_soc", name: "Socrates", look: { toga: "toga_olive", belt: "belt_blue", boots: "sandals", hat: null }, personality: "careful" }
];
// Starting market stalls: [npc id, item id, price]
ParthenonData.marketSeeds = [
    ["npc_demo", "belt_leather", 125], ["npc_cal", "toga_rose", 230], ["npc_leon", "boots_red", 340],
    ["npc_ari", "hat_cowboy", 560], ["npc_soc", "laurel", 280], ["npc_demo", "boots_brown", 140],
    ["npc_cal", "belt_blue", 150], ["npc_leon", "toga_crimson", 470], ["npc_ari", "boots_hermes", 2600],
    ["npc_soc", "belt_silver", 640], ["npc_ari", "toga_gold", 2900]
];
