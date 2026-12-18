# server/ (placeholder)

There is no server yet. The prototype runs entirely in the browser and saves to `localStorage`.

This folder is reserved for the future online version: accounts, and a server that owns
drachma balances, inventories, market listings and trades.

The plan is that the actions in `core/state.js` (`window.GameState`) become requests to that
server. Screens and games already go through those actions, so they should not need to change.
