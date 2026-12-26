const express = require('express');
const { LIBRARY_ROOT, getAlbum } = require('../library');
const { convertForDevice } = require('./converter');
const { EspClient } = require('./esp-client');
const { TransferQueue, deviceFolder } = require('./transfer-queue');

const client = new EspClient(process.env.DEVICE_URL || 'http://retroducer.local');
const queue = new TransferQueue({ client, convert: convertForDevice, libraryRoot: LIBRARY_ROOT });

const router = express.Router();

// ─────────────────────────────────────────────
// GET /api/device
// Connection, space, albums on the device and pending transfers
// ─────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { freeBytes, totalBytes } = await client.getStatus();
    const albums = await client.getAlbums();
    res.json({ connected: true, freeBytes, totalBytes, albums, transfers: queue.list() });
  } catch {
    res.json({ connected: false, freeBytes: 0, totalBytes: 0, albums: [], transfers: queue.list() });
  }
});

// ─────────────────────────────────────────────
// POST /api/device/albums  { albumId }
// Queues an album. The transfer goes on even if the page is closed.
// ─────────────────────────────────────────────
router.post('/albums', async (req, res) => {
  const { albumId } = req.body;
  const album = typeof albumId === 'string' ? await getAlbum(albumId) : null;
  if (!album) return res.sendStatus(404);
  queue.add(album);
  res.sendStatus(202);
});

// ─────────────────────────────────────────────
// DELETE /api/device/albums/:id
// ─────────────────────────────────────────────
router.delete('/albums/:id', async (req, res) => {
  if (queue.isPending(req.params.id)) return res.sendStatus(409);
  try {
    await client.deleteAlbum(deviceFolder(req.params.id));
    res.sendStatus(204);
  } catch {
    res.sendStatus(502);
  }
});

module.exports = router;
