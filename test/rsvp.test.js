const test = require('node:test');
const assert = require('node:assert');
const rsvp = require('../src/rsvp');

const ev = (capacity) => ({ capacity, rsvps: [] });

test('first users are going, the rest are waitlisted', () => {
  const e = ev(2);
  assert.strictEqual(rsvp.join(e, 1).status, 'going');
  assert.strictEqual(rsvp.join(e, 2).status, 'going');
  assert.strictEqual(rsvp.join(e, 3).status, 'waitlisted');
});

test('joining twice is rejected', () => {
  const e = ev(2);
  rsvp.join(e, 1);
  assert.strictEqual(rsvp.join(e, 1).ok, false);
});

test('leaving promotes the first waitlisted user', () => {
  const e = ev(2);
  [1, 2, 3, 4].forEach((u) => rsvp.join(e, u));
  const r = rsvp.leave(e, 1);
  assert.strictEqual(r.promoted, 3);
  assert.strictEqual(rsvp.statusFor(e, 3), 'going');
  assert.strictEqual(rsvp.statusFor(e, 4), 'waitlisted');
});

test('a waitlisted user leaving promotes nobody', () => {
  const e = ev(1);
  [1, 2, 3].forEach((u) => rsvp.join(e, u));
  assert.strictEqual(rsvp.leave(e, 2).promoted, null);
  assert.strictEqual(rsvp.statusFor(e, 1), 'going');
});

test('leaving when nobody is waiting promotes nobody', () => {
  const e = ev(3);
  rsvp.join(e, 1);
  assert.strictEqual(rsvp.leave(e, 1).promoted, null);
});
