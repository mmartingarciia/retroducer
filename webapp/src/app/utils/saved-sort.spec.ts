import { SavedSort, compareText } from './saved-sort';

describe('SavedSort', () => {
  const create = () =>
    new SavedSort<string>('orden', [
      { label: 'Recientes' },
      { label: 'Alfabético', compare: compareText },
    ]);
  const items = ['Disco 10', 'álbum', 'Disco 2', 'Banda'];

  it('empieza como llegó la lista, y va y vuelve sin tocarla', () => {
    const sort = create();
    expect(sort.apply(items)).toEqual(items);
    sort.next();
    expect(sort.apply(items)).toEqual(['álbum', 'Banda', 'Disco 2', 'Disco 10']);
    sort.next();
    expect(sort.apply(items)).toEqual(['Disco 10', 'álbum', 'Disco 2', 'Banda']);
  });

  it('se acuerda de lo elegido', () => {
    create().next();
    expect(create().label()).toBe('Alfabético');
  });
});
