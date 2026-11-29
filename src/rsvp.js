// Capacity and waitlist rules, kept separate from HTTP so they are easy to test.
function attendees(event) {
  return event.rsvps.slice(0, event.capacity);
}

function waitlist(event) {
  return event.rsvps.slice(event.capacity);
}

function join(event, userId) {
  if (event.rsvps.includes(userId)) return { ok: false, reason: 'already joined' };
  event.rsvps.push(userId);
  const status = event.rsvps.length <= event.capacity ? 'going' : 'waitlisted';
  return { ok: true, status };
}

function leave(event, userId) {
  const i = event.rsvps.indexOf(userId);
  if (i === -1) return { ok: false, reason: 'not joined' };
  event.rsvps.splice(i, 1);
  // Everyone behind the leaver moves up one place, so the first waitlisted user gets the free spot.
  const promoted = event.rsvps.length >= event.capacity ? event.rsvps[event.capacity - 1] : null;
  const wasGoing = i < event.capacity;
  return { ok: true, promoted: wasGoing ? promoted : null };
}

function statusFor(event, userId) {
  const i = event.rsvps.indexOf(userId);
  if (i === -1) return null;
  return i < event.capacity ? 'going' : 'waitlisted';
}

module.exports = { attendees, waitlist, join, leave, statusFor };
