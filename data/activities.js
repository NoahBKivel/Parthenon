/* data/activities.js - tuning for the side activities. Content only, no logic. */
window.ParthenonData = window.ParthenonData || {};
ParthenonData.sideLimits = { memory: 3, lyre: 3 };   // plays per day
ParthenonData.daily = { base: 150, step: 50, maxSteps: 6 };  // daily gift = base + step * min(streak - 1, maxSteps)
