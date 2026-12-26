const fs = require('fs');
const path = require('path');
const mm = require('music-metadata');

// --- CONFIGURATION ---
// The root folder where your FLAC files live.
// Sub-folders are treated as Albums.
// Override with the LIBRARY_ROOT environment variable.
const LIBRARY_ROOT = process.env.LIBRARY_ROOT || 'D:\\retroducer';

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

    // Relative path from LIBRARY_ROOT for the audio endpoint
    const relativePath = path.relative(LIBRARY_ROOT, filePath);
    const id = Buffer.from(filePath).toString('base64url');

    return {
      id, // unique, stable ID
      filename: relativePath,                          // e.g. "Tame Impala/Currents/01 - Let It Happen.flac"
      title: common.title || path.basename(filePath, '.flac'),
      artist: common.artist || common.albumartist || 'Unknown Artist',
      composer: common.composer?.[0] || null,
      genre: common.genre?.[0] || null,
      album: path.basename(path.dirname(filePath)),
      year: common.year || null,
      trackNumber: common.track?.no || null,
      duration: format.duration ? Math.round(format.duration) : null, // seconds
      // Relative to this server. The date makes browsers reload a cover that changed.
      cover: common.picture?.length ? `/api/cover/${id}?v=${fs.statSync(filePath).mtimeMs}` : null,
    };
  } catch (err) {
    console.warn(`  ⚠ Could not read metadata for: ${filePath}`, err.message);
    const relativePath = path.relative(LIBRARY_ROOT, filePath);
    return {
      id: Buffer.from(filePath).toString('base64url'),
      filename: relativePath,
      title: path.basename(filePath, '.flac'),
      artist: 'Unknown Artist',
      composer: null,
      genre: null,
      album: path.basename(path.dirname(filePath)),
      year: null,
      trackNumber: null,
      duration: null,
      cover: null,
    };
  }
}

// Natural order: "2" goes before "10"
const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true });

// Classical albums are listed by composer, the rest by artist
function albumArtist(track) {
  const isClassical = /classical|string quartet/i.test(track.genre || '');
  return (isClassical && track.composer) || track.artist;
}

// Track numbers are only useful if every track in the folder has one
function sortAlbumTracks(tracks) {
  const numbered = tracks.every((t) => t.trackNumber);
  tracks.sort(
    (a, b) =>
      (numbered ? a.trackNumber - b.trackNumber : 0) || byName(a.filename, b.filename)
  );
}

// Builds an album from the tracks of one folder
function toAlbum(folder, tracks) {
  const [first] = tracks;
  const album = {
    id: Buffer.from(folder).toString('base64url'),
    title: first.album,
    artist: albumArtist(first),
    year: first.year,
    cover: first.cover, // use first track's cover for the album
    tracks,
  };
  sortAlbumTracks(album.tracks);
  return album;
}

// Every album in the library, sorted by artist and title
async function getAlbums() {
  const tracks = await getTracks();

  const folders = new Map();
  for (const track of tracks) {
    const folder = path.dirname(track.filename);
    if (!folders.has(folder)) folders.set(folder, []);
    folders.get(folder).push(track);
  }

  return [...folders]
    .map(([folder, folderTracks]) => toAlbum(folder, folderTracks))
    .sort((a, b) => a.artist.localeCompare(b.artist) || byName(a.title, b.title));
}

function getTracks() {
  return Promise.all(findFlacFiles(LIBRARY_ROOT).map(getTrackMetadata));
}

// A single album, without scanning the whole library. null if it doesn't exist.
async function getAlbum(id) {
  const folder = path.normalize(Buffer.from(id, 'base64url').toString());
  const dir = path.resolve(LIBRARY_ROOT, folder);
  if (!isInsideLibrary(dir) || !fs.existsSync(dir)) return null;

  const files = findFlacFiles(dir).filter((file) => path.dirname(file) === dir);
  if (!files.length) return null;
  return toAlbum(folder, await Promise.all(files.map(getTrackMetadata)));
}

function isInsideLibrary(file) {
  const root = path.resolve(LIBRARY_ROOT);
  return file === root || file.startsWith(root + path.sep);
}

module.exports = { LIBRARY_ROOT, getAlbum, getAlbums, getTracks };
