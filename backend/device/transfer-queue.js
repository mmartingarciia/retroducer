const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

/** Short and safe folder name for the SD card: titles have accents, slashes, etc. */
function deviceFolder(albumId) {
  return crypto.createHash('sha1').update(albumId).digest('hex').slice(0, 12);
}

/** Some titles have the accent apart from its letter, which the device's screen cannot draw. */
function composed(text) {
  return text?.normalize('NFC');
}

/** Sends albums to the device one at a time, in the order they were requested. */
class TransferQueue {
  constructor({ client, convert, libraryRoot }) {
    this.client = client;
    this.convert = convert;
    this.libraryRoot = libraryRoot;
    this.transfers = [];
    this.running = false;
  }

  /** What the webapp shows: waiting, sending and failed albums. */
  list() {
    return this.transfers.map(({ album, state, sent, error }) => ({
      albumId: album.id,
      title: album.title,
      artist: album.artist,
      state,
      sent,
      total: album.tracks.length,
      error,
    }));
  }

  isPending(albumId) {
    return this.transfers.some((t) => t.album.id === albumId && t.state !== 'failed');
  }

  /** Adding an album that had failed tries again. */
  add(album) {
    if (this.isPending(album.id)) return;
    this.transfers = this.transfers.filter((t) => t.album.id !== album.id);
    this.transfers.push({ album, state: 'waiting', sent: 0, error: null });
    this.run();
  }

  async run() {
    if (this.running) return;
    this.running = true;
    let transfer;
    while ((transfer = this.transfers.find((t) => t.state === 'waiting'))) {
      transfer.state = 'sending';
      try {
        await this.send(transfer);
        this.transfers = this.transfers.filter((t) => t !== transfer);
      } catch (err) {
        console.warn(`  ⚠ Could not send "${transfer.album.title}":`, err.message);
        transfer.state = 'failed';
        transfer.error = err.userMessage || 'Se cortó el envío. Probá de nuevo.';
      }
    }
    this.running = false;
  }

  async send(transfer) {
    const { album } = transfer;
    const folder = deviceFolder(album.id);
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'retroducer-'));
    try {
      const tracks = [];
      for (const [index, track] of album.tracks.entries()) {
        const name = `${String(index + 1).padStart(3, '0')}.flac`;
        const file = path.join(tempDir, name);
        await this.convert(path.join(this.libraryRoot, track.filename), file);
        await this.checkSpace(file);
        await this.client.sendFile(folder, name, file);
        await fs.promises.rm(file);
        tracks.push({ file: name, title: composed(track.title), artist: composed(track.artist), duration: track.duration });
        transfer.sent = tracks.length;
      }
      // Goes last: an album without this file is an incomplete one
      const { id, title, artist } = album;
      await this.client.sendJson(folder, 'album.json', { id, title: composed(title), artist: composed(artist), tracks });
    } catch (err) {
      await this.client.deleteAlbum(folder).catch(() => {});
      throw err;
    } finally {
      await fs.promises.rm(tempDir, { recursive: true, force: true });
    }
  }

  async checkSpace(file) {
    const [{ size }, { freeBytes }] = await Promise.all([
      fs.promises.stat(file),
      this.client.getStatus(),
    ]);
    if (size <= freeBytes) return;
    const error = new Error('Not enough space');
    error.userMessage = 'No entra: falta espacio en el dispositivo.';
    throw error;
  }
}

module.exports = { TransferQueue, deviceFolder };
