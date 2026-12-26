const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const mm = require('music-metadata');

const app = express();
const PORT = process.env.PORT || 3000;

// --- CONFIGURATION ---
// The root folder where your FLAC files live.
// Sub-folders are treated as Albums.
// Override with the LIBRARY_ROOT environment variable.
const LIBRARY_ROOT = process.env.LIBRARY_ROOT || 'D:\\retroducer';

app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────────
// HELPER: recursively find all .flac files
// ─────────────────────────────────────────────
function findFlacFiles(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(findFlacFiles(fullPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.flac')) {
      results.push(fullPath);
    }
  }
  return results;
}

// ─────────────────────────────────────────────
// HELPER: extract metadata from a single file
// ─────────────────────────────────────────────
async function getTrackMetadata(filePath) {
  try {
    const meta = await mm.parseFile(filePath, { skipCovers: false });
    const { common, format } = meta;

    // Extract cover art as base64 data URL (if present)
    let coverUrl = null;
    if (common.picture && common.picture.length > 0) {
      const pic = common.picture[0];
      const base64 = Buffer.from(pic.data).toString('base64');
      coverUrl = `data:${pic.format};base64,${base64}`;
    }

    // Relative path from LIBRARY_ROOT for the audio endpoint
    const relativePath = path.relative(LIBRARY_ROOT, filePath);

    return {
      id: Buffer.from(filePath).toString('base64url'), // unique, stable ID
      filename: relativePath,                          // e.g. "Tame Impala/Currents/01 - Let It Happen.flac"
      title: common.title || path.basename(filePath, '.flac'),
      artist: common.artist || common.albumartist || 'Unknown Artist',
      album: common.album || path.basename(path.dirname(filePath)),
      year: common.year || null,
      trackNumber: common.track?.no || null,
      duration: format.duration ? Math.round(format.duration) : null, // seconds
      cover: coverUrl,
    };
  } catch (err) {
    console.warn(`  ⚠ Could not read metadata for: ${filePath}`, err.message);
    const relativePath = path.relative(LIBRARY_ROOT, filePath);
    return {
      id: Buffer.from(filePath).toString('base64url'),
      filename: relativePath,
      title: path.basename(filePath, '.flac'),
      artist: 'Unknown Artist',
      album: path.basename(path.dirname(filePath)),
      year: null,
      trackNumber: null,
      duration: null,
      cover: null,
    };
  }
}

// ─────────────────────────────────────────────
// GET /api/library
// Returns all tracks grouped by album
// ─────────────────────────────────────────────
app.get('/api/library', async (req, res) => {
  console.log(`[GET] /api/library — scanning ${LIBRARY_ROOT}`);

  const flacFiles = findFlacFiles(LIBRARY_ROOT);
  console.log(`  Found ${flacFiles.length} FLAC files`);

  if (flacFiles.length === 0) {
    return res.json({ albums: [], tracks: [] });
  }

  // Read all metadata in parallel
  const tracks = await Promise.all(flacFiles.map(getTrackMetadata));

  // Sort: album name → track number → title
  tracks.sort((a, b) => {
    const albumCmp = a.album.localeCompare(b.album);
    if (albumCmp !== 0) return albumCmp;
    if (a.trackNumber && b.trackNumber) return a.trackNumber - b.trackNumber;
    return a.title.localeCompare(b.title);
  });

  // Group into albums
  const albumMap = new Map();
  for (const track of tracks) {
    const key = `${track.artist}___${track.album}`;
    if (!albumMap.has(key)) {
      albumMap.set(key, {
        id: Buffer.from(key).toString('base64url'),
        title: track.album,
        artist: track.artist,
        year: track.year,
        cover: track.cover,  // use first track's cover for the album
        tracks: [],
      });
    }
    albumMap.get(key).tracks.push(track);
  }

  const albums = Array.from(albumMap.values());

  res.json({ albums, tracks });
});

// ─────────────────────────────────────────────
// GET /api/library/tracks
// Returns flat list of all tracks (no grouping)
// ─────────────────────────────────────────────
app.get('/api/library/tracks', async (req, res) => {
  console.log(`[GET] /api/library/tracks`);
  const flacFiles = findFlacFiles(LIBRARY_ROOT);
  const tracks = await Promise.all(flacFiles.map(getTrackMetadata));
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
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    libraryRoot: LIBRARY_ROOT,
    exists: fs.existsSync(LIBRARY_ROOT),
  });
});

// ─────────────────────────────────────────────
// Start server
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🎵 Retroducer Backend running at http://localhost:${PORT}`);
  console.log(`   Library root : ${LIBRARY_ROOT}`);
  console.log(`   Exists       : ${fs.existsSync(LIBRARY_ROOT)}\n`);
});
