import { Queue } from './queue';

describe('Queue', () => {
  it('sigue con el resto de la lista desde el tema elegido', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c'], 1);
    expect(queue.current).toBe('b');
    expect(queue.upcoming).toEqual(['c']);
    expect(queue.next()).toBe('c');
    expect(queue.next()).toBeNull();
    expect(queue.current).toBe('c');
    expect(queue.prev()).toBe('b');
  });

  it('en aleatorio pasa por todos una vez y no corta el tema actual', () => {
    const queue = new Queue<number>();
    queue.load([0, 1, 2, 3, 4, 5], 2);
    queue.toggleShuffle();
    expect(queue.current).toBe(2);
    expect([2, ...queue.upcoming].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('al sacar el aleatorio vuelve al orden original desde el tema actual', () => {
    const queue = new Queue<number>();
    queue.toggleShuffle();
    queue.load([0, 1, 2, 3], 1);
    queue.toggleShuffle();
    expect(queue.current).toBe(1);
    expect(queue.upcoming).toEqual([2, 3]);
  });

  it('sin tema elegido, en aleatorio arranca por uno al azar', () => {
    const queue = new Queue<number>(() => 0.99);
    queue.toggleShuffle();
    queue.load([0, 1, 2, 3]);
    expect(queue.current).toBe(3);
  });

  it('vacía no rompe', () => {
    const queue = new Queue<number>();
    queue.load([]);
    queue.toggleShuffle();
    expect(queue.current).toBeNull();
    expect(queue.next()).toBeNull();
  });
});
