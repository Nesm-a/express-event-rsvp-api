const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createStore } = require('./store');
const rsvp = require('./rsvp');

function createApp({ secret = 'dev-secret-change-me', store = createStore() } = {}) {
  const app = express();
  app.use(express.json());

  function auth(req, res, next) {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    try {
      req.user = jwt.verify(token, secret);
      next();
    } catch {
      res.status(401).json({ error: 'login required' });
    }
  }

  const findEvent = (id) => store.events.find((e) => e.id === Number(id));
  const present = (e) => ({
    id: e.id, title: e.title, date: e.date, capacity: e.capacity, owner: e.owner,
    going: rsvp.attendees(e).length, waitlisted: rsvp.waitlist(e).length,
  });

  app.post('/register', async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password || password.length < 6) {
      return res.status(400).json({ error: 'username and a password of 6+ characters are required' });
    }
    if (store.users.some((u) => u.username === username)) {
      return res.status(409).json({ error: 'username taken' });
    }
    const user = { id: store.nextId.user++, username, hash: await bcrypt.hash(password, 8) };
    store.users.push(user);
    res.status(201).json({ id: user.id, username });
  });

  app.post('/login', async (req, res) => {
    const { username, password } = req.body || {};
    const user = store.users.find((u) => u.username === username);
    if (!user || !(await bcrypt.compare(password || '', user.hash))) {
      return res.status(401).json({ error: 'wrong username or password' });
    }
    res.json({ token: jwt.sign({ id: user.id, username }, secret, { expiresIn: '2h' }) });
  });

  app.get('/events', (req, res) => {
    const upcoming = req.query.upcoming === 'true';
    const today = new Date().toISOString().slice(0, 10);
    const list = store.events.filter((e) => !upcoming || e.date >= today);
    res.json(list.sort((a, b) => a.date.localeCompare(b.date)).map(present));
  });

  app.post('/events', auth, (req, res) => {
    const { title, date, capacity } = req.body || {};
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !Number.isInteger(capacity) || capacity < 1) {
      return res.status(400).json({ error: 'title, date (YYYY-MM-DD) and capacity (whole number, 1+) are required' });
    }
    const event = { id: store.nextId.event++, title, date, capacity, owner: req.user.id, rsvps: [] };
    store.events.push(event);
    res.status(201).json(present(event));
  });

  app.get('/events/:id', (req, res) => {
    const e = findEvent(req.params.id);
    if (!e) return res.status(404).json({ error: 'no such event' });
    res.json(present(e));
  });

  app.delete('/events/:id', auth, (req, res) => {
    const e = findEvent(req.params.id);
    if (!e) return res.status(404).json({ error: 'no such event' });
    if (e.owner !== req.user.id) return res.status(403).json({ error: 'only the organiser can delete' });
    store.events.splice(store.events.indexOf(e), 1);
    res.status(204).end();
  });

  app.post('/events/:id/rsvp', auth, (req, res) => {
    const e = findEvent(req.params.id);
    if (!e) return res.status(404).json({ error: 'no such event' });
    const r = rsvp.join(e, req.user.id);
    if (!r.ok) return res.status(409).json({ error: r.reason });
    res.status(201).json({ status: r.status });
  });

  app.delete('/events/:id/rsvp', auth, (req, res) => {
    const e = findEvent(req.params.id);
    if (!e) return res.status(404).json({ error: 'no such event' });
    const r = rsvp.leave(e, req.user.id);
    if (!r.ok) return res.status(404).json({ error: r.reason });
    res.json({ left: true, promoted: r.promoted });
  });

  app.get('/events/:id/rsvp', auth, (req, res) => {
    const e = findEvent(req.params.id);
    if (!e) return res.status(404).json({ error: 'no such event' });
    const status = rsvp.statusFor(e, req.user.id);
    if (!status) return res.status(404).json({ error: 'not joined' });
    res.json({ status });
  });

  return app;
}

module.exports = { createApp };
