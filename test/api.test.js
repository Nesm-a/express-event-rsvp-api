const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { createApp } = require('../src/app');

async function user(app, name) {
  await request(app).post('/register').send({ username: name, password: 'secret123' });
  const r = await request(app).post('/login').send({ username: name, password: 'secret123' });
  return { Authorization: `Bearer ${r.body.token}` };
}

test('register validation and duplicate names', async () => {
  const app = createApp();
  let r = await request(app).post('/register').send({ username: 'a', password: '1' });
  assert.strictEqual(r.status, 400);
  await request(app).post('/register').send({ username: 'a', password: 'secret123' });
  r = await request(app).post('/register').send({ username: 'a', password: 'secret123' });
  assert.strictEqual(r.status, 409);
});

test('creating events needs a login and valid data', async () => {
  const app = createApp();
  let r = await request(app).post('/events').send({ title: 'x', date: '2030-01-01', capacity: 5 });
  assert.strictEqual(r.status, 401);
  const h = await user(app, 'sara');
  r = await request(app).post('/events').set(h).send({ title: 'x', date: 'soon', capacity: 5 });
  assert.strictEqual(r.status, 400);
  r = await request(app).post('/events').set(h).send({ title: 'x', date: '2030-01-01', capacity: 5 });
  assert.strictEqual(r.status, 201);
});

test('full flow: capacity, waitlist and promotion', async () => {
  const app = createApp();
  const sara = await user(app, 'sara');
  const omar = await user(app, 'omar');
  const lina = await user(app, 'lina');
  await request(app).post('/events').set(sara).send({ title: 'Meetup', date: '2030-05-05', capacity: 1 });

  let r = await request(app).post('/events/1/rsvp').set(sara);
  assert.deepStrictEqual(r.body, { status: 'going' });
  r = await request(app).post('/events/1/rsvp').set(omar);
  assert.deepStrictEqual(r.body, { status: 'waitlisted' });
  r = await request(app).post('/events/1/rsvp').set(lina);
  assert.strictEqual(r.body.status, 'waitlisted');

  r = await request(app).get('/events/1');
  assert.strictEqual(r.body.going, 1);
  assert.strictEqual(r.body.waitlisted, 2);

  r = await request(app).delete('/events/1/rsvp').set(sara);
  assert.strictEqual(r.body.left, true);
  r = await request(app).get('/events/1/rsvp').set(omar);
  assert.strictEqual(r.body.status, 'going');
});

test('only the organiser can delete an event', async () => {
  const app = createApp();
  const sara = await user(app, 'sara');
  const omar = await user(app, 'omar');
  await request(app).post('/events').set(sara).send({ title: 'x', date: '2030-01-01', capacity: 2 });
  let r = await request(app).delete('/events/1').set(omar);
  assert.strictEqual(r.status, 403);
  r = await request(app).delete('/events/1').set(sara);
  assert.strictEqual(r.status, 204);
  r = await request(app).get('/events/1');
  assert.strictEqual(r.status, 404);
});

test('upcoming filter hides past events', async () => {
  const app = createApp();
  const h = await user(app, 'sara');
  await request(app).post('/events').set(h).send({ title: 'old', date: '2000-01-01', capacity: 2 });
  await request(app).post('/events').set(h).send({ title: 'new', date: '2999-01-01', capacity: 2 });
  const r = await request(app).get('/events?upcoming=true');
  assert.deepStrictEqual(r.body.map((e) => e.title), ['new']);
});
