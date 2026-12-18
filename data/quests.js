/* data/quests.js - quest pool. Content only, no logic.
   type is the kind of progress the core counts (see core/state.js questProgress). */
window.ParthenonData = window.ParthenonData || {};
ParthenonData.quests = [
  { id: "q_plinko3", giver: "Zeus", text: "Drop the ball in Plinko 3 times. The fates want to see some bouncing!", type: "plinko_plays", target: 3, reward: 120, xp: 30 },
  { id: "q_ostraka", giver: "Old potter", text: "I hid 3 painted ostraka around the agora. Find them for me, will you?", type: "ostraka", target: 3, reward: 150, xp: 35 },
  { id: "q_memory", giver: "Oracle of Delphi", text: "Prove your memory at the Oracle Stones and finish a game.", type: "memory_wins", target: 1, reward: 140, xp: 30 },
  { id: "q_list", giver: "Demosthenes", text: "Open your own stall! List any cosmetic for sale in the Agora Market.", type: "listings", target: 1, reward: 100, xp: 25 },
  { id: "q_lyre", giver: "Apollo's muse", text: "Play the Lyre of Apollo and score at least 3 perfect notes.", type: "lyre_perfect", target: 3, reward: 130, xp: 30 },
  { id: "q_edge", giver: "Zeus", text: "Strike the edge! Land a Plinko ball on a 5x slot or better.", type: "plinko_big", target: 1, reward: 200, xp: 45 },
  { id: "q_hat", giver: "Calliope", text: "A citizen should have style. Wear any hat for me.", type: "wear_hat", target: 1, reward: 90, xp: 20 },
  { id: "q_buy", giver: "Ariadne", text: "Support the market: buy any item from another player's stall.", type: "market_buys", target: 1, reward: 110, xp: 25 }
];
