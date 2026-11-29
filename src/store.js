// In-memory store. Swap this module for a database if you want persistence.
function createStore() {
  return { users: [], events: [], nextId: { user: 1, event: 1 } };
}
module.exports = { createStore };
