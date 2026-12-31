const express = require('express');
const { PlayerWindows } = require('./player-windows');

// What the mouse buttons ask for, with the name it has in the player
const SHORTCUTS = { next: 'next', previous: 'prev', toggle: 'togglePlay' };

// Lets the mouse buttons and other devices control the player, which lives in a window
// of the web app. The window decides which commands it accepts.
const router = express.Router();
const remotes = new Set();
const windows = new PlayerWindows((changes) => {
  for (const send of remotes) send(changes);
});

// A queue can have thousands of tracks
router.use(express.json({ limit: '10mb' }));

// Keeps the answer open to send messages (server-sent events)
function openStream(res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  res.flushHeaders();
  return (message) => res.write(`data: ${JSON.stringify(message)}\n\n`);
}

// ─────────────────────────────────────────────
// GET /api/remote/windows/:id
// A window that plays music listens here: { name, args } for each command
// ─────────────────────────────────────────────
router.get('/windows/:id', (req, res) => {
  const send = openStream(res);
  windows.open(req.params.id, send);
  req.on('close', () => windows.close(req.params.id, send));
});

// ─────────────────────────────────────────────
// POST /api/remote/windows/:id
// That window tells what changed: { volume: 0.5 }
// ─────────────────────────────────────────────
router.post('/windows/:id', (req, res) => {
  res.sendStatus(windows.update(req.params.id, req.body) ? 204 : 404);
});

// ─────────────────────────────────────────────
// GET /api/remote/state
// A remote listens here: first the whole state, then only what changes.
// null means that there is no window to control.
// ─────────────────────────────────────────────
router.get('/state', (req, res) => {
  const send = openStream(res);
  send(windows.state);
  remotes.add(send);
  req.on('close', () => remotes.delete(send));
});

// ─────────────────────────────────────────────
// POST /api/remote/commands
// { name: 'setVolume', args: [0.5] }
// ─────────────────────────────────────────────
router.post('/commands', (req, res) => {
  const { name, args } = req.body;
  if (typeof name !== 'string' || (args && !Array.isArray(args))) return res.sendStatus(400);
  sendCommand(res, name, args);
});

// ─────────────────────────────────────────────
// POST /api/remote/next, POST /api/remote/previous, POST /api/remote/toggle
// ─────────────────────────────────────────────
router.post('/:shortcut', (req, res) => {
  const { shortcut } = req.params;
  if (!Object.hasOwn(SHORTCUTS, shortcut)) return res.sendStatus(404);
  sendCommand(res, SHORTCUTS[shortcut]);
});

// 409: there is no window open
function sendCommand(res, name, args) {
  res.sendStatus(windows.command(name, args) ? 204 : 409);
}

module.exports = router;
