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

  it('lo que se suma va antes que el resto de la lista, en el orden en que se sumó', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c'], 0);
    queue.append(['x']);
    queue.append(['y']);
    expect(queue.current).toBe('a');
    expect(queue.upcoming).toEqual(['x', 'y', 'b', 'c']);

    queue.next();
    queue.append(['z']);
    expect(queue.upcoming).toEqual(['y', 'z', 'b', 'c']);

    queue.insertNext(['ya']);
    expect(queue.upcoming).toEqual(['ya', 'y', 'z', 'b', 'c']);
  });

  it('cuando ya sonó todo lo sumado, lo nuevo vuelve a ir después del tema actual', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c'], 0);
    queue.append(['x']);
    queue.skip(2);
    expect(queue.current).toBe('b');
    queue.append(['y']);
    expect(queue.upcoming).toEqual(['y', 'c']);
  });

  it('lo sumado sigue primero al poner y sacar el aleatorio', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c', 'd'], 0);
    queue.append(['x']);
    queue.append(['y']);
    queue.toggleShuffle();
    expect(queue.current).toBe('a');
    expect(queue.upcoming.slice(0, 2)).toEqual(['x', 'y']);
    queue.append(['z']);
    queue.toggleShuffle();
    expect(queue.upcoming).toEqual(['x', 'y', 'z', 'b', 'c', 'd']);
  });

  it('suma a continuación y se puede volver al tema anterior', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c'], 1);
    queue.insertNext(['x', 'y']);
    expect(queue.current).toBe('b');
    expect(queue.upcoming).toEqual(['x', 'y', 'c']);
    expect(queue.prev()).toBe('a');
  });

  it('a continuación en aleatorio va antes que el resto y se ordena al sacarlo', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c', 'd'], 1);
    queue.toggleShuffle();
    queue.insertNext(['x', 'y']);
    expect(queue.current).toBe('b');
    expect(queue.upcoming.slice(0, 2).sort()).toEqual(['x', 'y']);
    queue.toggleShuffle();
    expect(queue.current).toBe('b');
    expect(queue.upcoming).toEqual(['x', 'y', 'c', 'd']);
  });

  it('vacía no rompe', () => {
    const queue = new Queue<number>();
    queue.load([]);
    queue.toggleShuffle();
    expect(queue.current).toBeNull();
    expect(queue.next()).toBeNull();
  });

  it('mover cambia lo que sigue y se conserva al poner y sacar el aleatorio', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c', 'd'], 0);
    queue.move(3, 1);
    expect(queue.upcoming).toEqual(['d', 'b', 'c']);
    queue.toggleShuffle();
    queue.toggleShuffle();
    expect(queue.upcoming).toEqual(['d', 'b', 'c']);
    expect(queue.next()).toBe('d');
    expect(queue.prev()).toBe('a');
  });

  it('lo movido en aleatorio se pierde al sacarlo', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c', 'd'], 0);
    queue.toggleShuffle();
    queue.append(['x', 'y']);
    queue.move(5, 1);
    queue.move(2, 5);
    queue.toggleShuffle();
    expect(queue.upcoming.slice(2)).toEqual(['b', 'c', 'd']);
    expect(queue.upcoming.slice(0, 2).sort()).toEqual(['x', 'y']);
  });

  it('después de mover, lo que se suma va tras lo ya sumado y antes que el resto', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c'], 0);
    queue.append(['x', 'y']);
    queue.move(1, 2); // entre los sumados
    queue.append(['z']);
    expect(queue.upcoming).toEqual(['y', 'x', 'z', 'b', 'c']);
    queue.move(5, 2); // uno de la lista, entre los sumados
    queue.append(['w']);
    expect(queue.upcoming).toEqual(['y', 'c', 'x', 'z', 'w', 'b']);
    queue.move(1, 6); // un sumado, al fondo
    queue.append(['v']);
    expect(queue.upcoming).toEqual(['c', 'x', 'z', 'w', 'v', 'b', 'y']);
    queue.toggleShuffle();
    expect(queue.upcoming.slice(0, 5)).toEqual(['c', 'x', 'z', 'w', 'v']);
    queue.toggleShuffle();
    expect(queue.upcoming).toEqual(['c', 'x', 'z', 'w', 'v', 'b', 'y']);
  });

  it('quita temas, y no vuelven al sacar el aleatorio', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c', 'd'], 1);
    queue.append(['x', 'y']);
    queue.remove(1);
    queue.append(['z']);
    expect(queue.upcoming).toEqual(['y', 'z', 'c', 'd']);
    queue.toggleShuffle();
    queue.remove(queue.upcoming.indexOf('c') + 1);
    queue.toggleShuffle();
    expect(queue.current).toBe('b');
    expect(queue.upcoming).toEqual(['y', 'z', 'd']);
    expect(queue.prev()).toBe('a');
  });

  it('no mueve ni quita lo que ya sonó, lo actual ni lo que no existe', () => {
    const queue = new Queue<string>();
    queue.load(['a', 'b', 'c'], 1);
    for (const steps of [-1, 0, 2]) {
      queue.move(steps, 1);
      queue.move(1, steps);
      queue.remove(steps);
    }
    expect(queue.current).toBe('b');
    expect(queue.upcoming).toEqual(['c']);
  });
});
