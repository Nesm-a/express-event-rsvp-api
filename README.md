# express-event-rsvp-api

A REST API for events and RSVPs built with Express. Users register and log in (bcrypt and JWT), organisers create events with a capacity, and extra RSVPs go on a waitlist that promotes the next person when someone leaves. The RSVP rules are in their own module and tested separately from the HTTP layer. Data is kept in memory, so it resets when the server restarts. A learning project, not production code.

This is a practice project I wrote while learning. It is not production code and was not part of any job or team project.

## Run

```
npm install && npm start
```

## Test

```
npm test
```
