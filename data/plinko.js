/* data/plinko.js - Plinko payout tables and bet limits. Content only, no logic.
   Each table has 13 multipliers, one per slot, left to right (12 rows of pegs).
   Landing slot follows a binomial distribution: every peg sends the ball left or right 50/50. */
window.ParthenonData = window.ParthenonData || {};
ParthenonData.plinko = {
  rows: 12,
  tables: {
    low:    [5.6, 2.1, 1.4, 1.1, 1.0, 0.9, 0.7, 0.9, 1.0, 1.1, 1.4, 2.1, 5.6],
    medium: [15, 5, 2.5, 1.4, 1.1, 0.7, 0.3, 0.7, 1.1, 1.4, 2.5, 5, 15],
    high:   [58, 12, 4, 1.5, 0.6, 0.3, 0.2, 0.3, 0.6, 1.5, 4, 12, 58]
  },
  betMin: 5,
  betMax: 500
};
