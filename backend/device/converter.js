const { execFile } = require('child_process');
const { promisify } = require('util');
const mm = require('music-metadata');

const run = promisify(execFile);

// What Bluetooth headphones receive: sending more than this only takes up space
const SAMPLE_RATE = 44100;
const BITS = 16;
const CHANNELS = 2;

async function getFormat(file) {
  return (await mm.parseFile(file, { skipCovers: true })).format;
}

function fitsDevice({ sampleRate, bitsPerSample, numberOfChannels }) {
  return sampleRate === SAMPLE_RATE && bitsPerSample === BITS && numberOfChannels === CHANNELS;
}

/** Writes a FLAC the device can send as is, without the cover. Same quality if it already fits. */
async function convertForDevice(source, target) {
  const audio = fitsDevice(await getFormat(source))
    ? ['-c:a', 'copy']
    : [
        '-af', `aresample=${SAMPLE_RATE}:osf=s16:dither_method=triangular`,
        '-ac', String(CHANNELS),
        '-c:a', 'flac',
      ];
  await run('ffmpeg', ['-v', 'error', '-y', '-i', source, '-map', '0:a:0', ...audio, target]);
}

module.exports = { convertForDevice };
