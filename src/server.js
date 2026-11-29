const { createApp } = require('./app');

const port = process.env.PORT || 3000;
createApp({ secret: process.env.JWT_SECRET }).listen(port, () => {
  console.log(`listening on http://localhost:${port}`);
});
