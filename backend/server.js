const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const mm = require('music-metadata');
const { LIBRARY_ROOT, getAlbums, getTracks } = require('./library');
const { DEV_ORIGINS, onlyRetroducer } = require('./only-retroducer');
const deviceRoutes = require('./device/routes');
const remoteRoutes = require('./remote/routes');

const app = express();
const PORT = process.env.PORT || 3000;
const WEB_ROOT = path.join(__dirname, '../webapp/dist/webapp/browser');

app.use(onlyRetroducer);
app.use(cors({ origin: DEV_ORIGINS }));
app.use('/api/remote', remoteRoutes); // before the general JSON limit: it has its own
app.use(express.json());
app.use('/api/device', deviceRoutes);

// ─────────────────────────────────────────────
// GET /api/library
// Returns all tracks grouped by album (one folder = one album)
// ─────────────────────────────────────────────
app.get('/api/library', async (req, res) => {
  console.log(`[GET] /api/library — scanning ${LIBRARY_ROOT}`);
  const albums = await getAlbums();
  res.json({ albums, tracks: albums.flatMap((album) => album.tracks) });
});

// ─────────────────────────────────────────────
// GET /api/library/tracks
// Returns flat list of all tracks (no grouping)
// ─────────────────────────────────────────────
app.get('/api/library/tracks', async (req, res) => {
  console.log(`[GET] /api/library/tracks`);
  const tracks = await getTracks();
  tracks.sort((a, b) => a.title.localeCompare(b.title));
  res.json(tracks);
});

// ─────────────────────────────────────────────
// GET /api/audio/*
// Streams a FLAC file. The path is relative to LIBRARY_ROOT.
// Example: GET /api/audio/Tame Impala/Currents/01 - Let It Happen.flac
// ─────────────────────────────────────────────
app.get('/api/audio/*', (req, res) => {
  const relativePath = req.params[0]; // everything after /api/audio/
  const absolutePath = path.join(LIBRARY_ROOT, relativePath);

  // Security: ensure the resolved path is still inside LIBRARY_ROOT
  const realRoot = path.resolve(LIBRARY_ROOT);
  const realFile = path.resolve(absolutePath);
  if (!realFile.startsWith(realRoot)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  if (!fs.existsSync(realFile)) {
    return res.status(404).json({ error: 'File not found', path: relativePath });
  }

  const stat = fs.statSync(realFile);
  const fileSize = stat.size;
  const range = req.headers.range;

  // Support HTTP Range requests (needed for seek in <audio>)
  if (range) {
    const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
    const start = parseInt(startStr, 10);
    const end = endStr ? parseInt(endStr, 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'audio/flac',
    });
    fs.createReadStream(realFile, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'audio/flac',
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(realFile).pipe(res);
  }
});

// ─────────────────────────────────────────────
// GET /api/cover/:id
// Returns only the cover art for a track ID
// ─────────────────────────────────────────────
app.get('/api/cover/:id', async (req, res) => {
  const file = path.resolve(Buffer.from(req.params.id, 'base64url').toString());
  const insideLibrary = file.startsWith(path.resolve(LIBRARY_ROOT) + path.sep);
  if (!insideLibrary || !file.toLowerCase().endsWith('.flac') || !fs.existsSync(file)) {
    return res.sendStatus(404);
  }

  try {
    const { common } = await mm.parseFile(file);
    const picture = common.picture?.[0];
    if (!picture) return res.sendStatus(404);
    res.set('Cache-Control', 'max-age=86400').type(picture.format).send(Buffer.from(picture.data));
  } catch {
    res.sendStatus(404);
  }
});

// ─────────────────────────────────────────────
// GET /api/health
// ─────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    libraryRoot: LIBRARY_ROOT,
    exists: fs.existsSync(LIBRARY_ROOT),
  });
});

// ─────────────────────────────────────────────
// The compiled web app. Its screens have their own addresses (/albums, /tracks…),
// and all of them are the same page.
// ─────────────────────────────────────────────
app.use(express.static(WEB_ROOT));
app.get(/^\/(?!api\/)/, (req, res) => {
  res.sendFile('index.html', { root: WEB_ROOT }, (error) => {
    if (error) res.status(404).send('Falta compilar la web: npm --prefix webapp run build');
  });
});

// ─────────────────────────────────────────────
// Start server. Only for this computer: there is no login, and it can delete albums from the device.
// Tailscale is what lets the user's other devices in.
// ─────────────────────────────────────────────
app.listen(PORT, '127.0.0.1', () => {
  console.log(`\n🎵 Retroducer Backend running at http://localhost:${PORT}`);
  console.log(`   Library root : ${LIBRARY_ROOT}`);
  console.log(`   Exists       : ${fs.existsSync(LIBRARY_ROOT)}\n`);
});
