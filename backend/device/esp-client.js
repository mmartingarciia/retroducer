const fs = require('fs');

const TIMEOUT_MS = 3000;
// The card takes a while with albums of many tracks
const DELETE_TIMEOUT_MS = 60 * 1000;
const UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;

/** Talks to the player over HTTP. The protocol is described in simulator.js. */
class EspClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
  }

  async getStatus() {
    return (await this.request('/api/status')).json();
  }

  async getAlbums() {
    return (await this.request('/api/albums')).json();
  }

  async sendFile(album, name, filePath) {
    const { size } = await fs.promises.stat(filePath);
    await this.send(album, name, fs.createReadStream(filePath), size);
  }

  async sendJson(album, name, data) {
    const body = Buffer.from(JSON.stringify(data));
    await this.send(album, name, body, body.length);
  }

  async deleteAlbum(album) {
    await this.request(`/api/albums?${new URLSearchParams({ album })}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(DELETE_TIMEOUT_MS),
    });
  }

  send(album, name, body, size) {
    return this.request(`/api/files?${new URLSearchParams({ album, name })}`, {
      method: 'PUT',
      headers: { 'Content-Length': String(size) },
      body,
      duplex: 'half',
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
    });
  }

  async request(path, options = {}) {
    const response = await fetch(this.baseUrl + path, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...options,
    });
    if (!response.ok) throw new Error(`The device answered ${response.status} to ${path}`);
    return response;
  }
}

module.exports = { EspClient };
