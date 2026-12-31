const test = require('node:test');
const assert = require('node:assert');
const { PlayerWindows } = require('./player-windows');

function setup() {
  const changes = [];
  const commands = [];
  const windows = new PlayerWindows((change) => changes.push(structuredClone(change)));
  const open = (id) => {
    const send = ({ name }) => commands.push(`${id}:${name}`);
    windows.open(id, send);
    return send;
  };
  return { windows, changes, commands, open };
}

test('the last window that started playing gets the commands', () => {
  const { windows, commands, open } = setup();
  open('a');
  open('b');
  windows.command('next');
  windows.update('b', { isPlaying: true });
  windows.command('next');
  windows.update('a', { isPlaying: true });
  windows.update('b', { isPlaying: true, progress: 3 }); // it was already playing
  windows.command('next');
  assert.deepEqual(commands, ['a:next', 'b:next', 'a:next']);
});

test('the remotes only see the window in charge', () => {
  const { windows, changes, open } = setup();
  open('a');
  open('b');
  windows.update('a', { volume: 0.5 });
  windows.update('b', { volume: 0.1 });
  windows.update('b', { isPlaying: true });
  assert.deepEqual(changes, [{}, { volume: 0.5 }, { volume: 0.1, isPlaying: true }]);
});

test('when the window in charge closes, another one takes over', () => {
  const { windows, changes, commands, open } = setup();
  const a = open('a');
  const b = open('b');
  windows.close('a', a);
  assert.equal(windows.command('next'), true);
  windows.close('b', b);
  assert.equal(windows.command('next'), false);
  assert.deepEqual(commands, ['b:next']);
  assert.equal(changes.at(-1), null);
});

test('a reconnected window survives the close of its old connection', () => {
  const { windows, open } = setup();
  const old = open('a');
  open('a');
  windows.close('a', old);
  assert.equal(windows.command('next'), true);
  assert.equal(windows.update('unknown', {}), false);
});
