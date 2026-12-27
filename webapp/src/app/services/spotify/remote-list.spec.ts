import { RemoteList } from './remote-list';

describe('RemoteList', () => {
  const describeError = (error: unknown) => (error as Error).message;

  it('junta las páginas y se pide una sola vez', async () => {
    const getPages = vi.fn(async function* () {
      yield [1, 2];
      yield [3];
    });
    const list = new RemoteList(getPages, describeError);
    await Promise.all([list.load(), list.load()]);
    await list.load();
    expect(list.items()).toEqual([1, 2, 3]);
    expect(list.loading()).toBe(false);
    expect(getPages).toHaveBeenCalledOnce();
  });

  it('si falla lo dice y se puede reintentar', async () => {
    let fails = true;
    const list = new RemoteList(async function* () {
      yield [1];
      if (fails) throw new Error('sin internet');
    }, describeError);
    await list.load();
    expect(list.error()).toBe('sin internet');
    fails = false;
    await list.load();
    expect(list.error()).toBeNull();
    expect(list.items()).toEqual([1]);
  });

  it('al vaciarla descarta lo que estaba llegando', async () => {
    let arrive = () => {};
    const list = new RemoteList(async function* () {
      await new Promise<void>((resolve) => (arrive = resolve));
      yield ['de la cuenta anterior'];
    }, describeError);
    const loading = list.load();
    list.clear();
    arrive();
    await loading;
    expect(list.items()).toEqual([]);
    expect(list.loading()).toBe(false);
  });
});
