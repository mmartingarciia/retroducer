const express = require('express');

const COMMANDS = ['next', 'previous', 'toggle'];

// Lets the system (the mouse buttons) control the player, which lives in the web app
const router = express.Router();
const listeners = new Set();

// ─────────────────────────────────────────────
// GET /api/remote
// Stays open and sends each command to the web app (server-sent events)
// ─────────────────────────────────────────────
router.get('/', (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  res.flushHeaders();
  listeners.add(res);
  req.on('close', () => listeners.delete(res));
});

// ─────────────────────────────────────────────
// POST /api/remote/next, POST /api/remote/previous, POST /api/remote/toggle
// ─────────────────────────────────────────────
router.post('/:command', (req, res) => {
  const { command } = req.params;
  if (!COMMANDS.includes(command)) return res.sendStatus(404);
  for (const listener of listeners) listener.write(`data: ${command}\n\n`);
  res.sendStatus(204);
});

module.exports = router;
