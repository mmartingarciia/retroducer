// With `ng serve` the web app is in another port
const DEV_ORIGINS = ['http://localhost:4200', 'http://127.0.0.1:4200'];

// The names this server has: localhost, 127.0.0.1, and the ones Tailscale gives it (retroducer
// and *.ts.net). Any other is a web page whose domain was pointed at this computer.
function isOwnHost(host) {
  const name = host.replace(/:\d+$/, '').toLowerCase();
  if (!name) return false;
  return !name.includes('.') || name === '127.0.0.1' || /\.(localhost|ts\.net)$/.test(name);
}

// There is no login, so other web pages open in the browser must not be able to use the API.
// Browsers say in Origin which page is asking. Without it, it is not another page:
// it is the web app reading, or a program like curl (the mouse buttons).
function isAllowed({ host = '', origin }) {
  if (!isOwnHost(host)) return false;
  if (!origin || DEV_ORIGINS.includes(origin)) return true;
  return origin === `http://${host}` || origin === `https://${host}`;
}

function onlyRetroducer(req, res, next) {
  if (isAllowed(req.headers)) next();
  else res.sendStatus(403);
}

module.exports = { DEV_ORIGINS, isAllowed, onlyRetroducer };
