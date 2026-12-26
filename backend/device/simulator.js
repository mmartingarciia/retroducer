/**
 * Pretends to be the ESP32 so the rest can be tested without the hardware.
 * The firmware has to answer exactly like this:
 *
 *   GET    /api/status                     -> { id, freeBytes, totalBytes }
 *   GET    /api/albums                     -> [{ id, title, artist, trackCount, sizeBytes }]
 *   PUT    /api/files?album=…&name=…       saves the request body as /music/<album>/<name>
 *   DELETE /api/albums?album=…             deletes that folder
 *
 * `id` is different on each device and never changes.
 * An album is only listed once its album.json arrives, which is the last file sent.
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');

const PORT = process.env.SIMULATOR_PORT || 4300;
const SD_ROOT = process.env.SIMULATOR_SD || path.join(__dirname, 'simulated-sd');
const TOTAL_BYTES = Number(process.env.SIMULATOR_SD_GB || 4) * 1e9;
const MUSIC = path.join(SD_ROOT, 'music');

const DEVICE_ID = process.env.SIMULATOR_ID || '51a01d';
const SAFE_NAME = /^\w+(\.\w+)?$/;

fs.mkdirSync(MUSIC, { recursive: true });

const folderSize = (dir) =>
  fs.readdirSync(dir).reduce((sum, name) => sum + fs.statSync(path.join(dir, name)).size, 0);

const albumFolders = () => fs.readdirSync(MUSIC).map((name) => path.join(MUSIC, name));

const freeBytes = () => TOTAL_BYTES - albumFolders().reduce((sum, dir) => sum + folderSize(dir), 0);

const app = express();

app.get('/api/status', (req, res) => {
  res.json({ id: DEVICE_ID, freeBytes: freeBytes(), totalBytes: TOTAL_BYTES });
});

app.get('/api/albums', (req, res) => {
  const complete = albumFolders().filter((dir) => fs.existsSync(path.join(dir, 'album.json')));
  res.json(
    complete.map((dir) => {
      const { id, title, artist, tracks } = JSON.parse(
        fs.readFileSync(path.join(dir, 'album.json'), 'utf8')
      );
      return { id, title, artist, trackCount: tracks.length, sizeBytes: folderSize(dir) };
    })
  );
});

app.put('/api/files', async (req, res) => {
  const { album, name } = req.query;
  if (!SAFE_NAME.test(album) || !SAFE_NAME.test(name)) return res.sendStatus(400);
  if (Number(req.headers['content-length']) > freeBytes()) return res.sendStatus(507);

  const dir = path.join(MUSIC, album);
  fs.mkdirSync(dir, { recursive: true });
  try {
    await pipeline(req, fs.createWriteStream(path.join(dir, name)));
    res.sendStatus(201);
  } catch {
    res.destroy();
  }
});

app.delete('/api/albums', (req, res) => {
  const { album } = req.query;
  if (!SAFE_NAME.test(album)) return res.sendStatus(400);
  fs.rmSync(path.join(MUSIC, album), { recursive: true, force: true });
  res.sendStatus(204);
});

app.listen(PORT, () => console.log(`Simulated ESP32 at http://localhost:${PORT}, SD in ${SD_ROOT}`));
