// The open windows that can play music. Only one is in charge: it gets every command,
// and its state is the one the remotes see.
class PlayerWindows {
  // id → { send, state }, in the order they were opened
  windows = new Map();
  inCharge = null;

  // onChange(changes) runs with what is new in the state, or with null if no window is left
  constructor(onChange) {
    this.onChange = onChange;
  }

  // Everything the remotes need to draw the player, or null without windows
  get state() {
    return this.windows.get(this.inCharge)?.state ?? null;
  }

  open(id, send) {
    this.windows.set(id, { send, state: {} });
    if (!this.windows.has(this.inCharge)) this.putInCharge(id);
  }

  // `send` tells apart an old connection from the one that replaced it
  close(id, send) {
    if (this.windows.get(id)?.send !== send) return;
    this.windows.delete(id);
    if (id === this.inCharge) this.putInCharge([...this.windows.keys()].at(-1) ?? null);
  }

  // Merges what changed in a window. The last one that started playing takes charge.
  update(id, changes) {
    const window = this.windows.get(id);
    if (!window) return false;
    const startedPlaying = changes.isPlaying && !window.state.isPlaying;
    Object.assign(window.state, changes);
    if (startedPlaying && id !== this.inCharge) this.putInCharge(id);
    else if (id === this.inCharge) this.onChange(changes);
    return true;
  }

  command(name, args = []) {
    const window = this.windows.get(this.inCharge);
    window?.send({ name, args });
    return Boolean(window);
  }

  putInCharge(id) {
    this.inCharge = id;
    this.onChange(this.state);
  }
}

module.exports = { PlayerWindows };
