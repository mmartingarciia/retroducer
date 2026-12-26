import { matchesSearch } from './matches-search';

describe('matchesSearch', () => {
  it('ignora tildes y mayúsculas', () => {
    expect(matchesSearch('DVORAK', ['Antonín Dvořák'])).toBe(true);
    expect(matchesSearch('sinfonía', ['Sinfonia n.º 3'])).toBe(true);
  });

  it('busca todas las palabras, aunque estén en campos distintos', () => {
    expect(matchesSearch('brahms 3', ['Sinfonía n.º 3', 'Johannes Brahms'])).toBe(true);
    expect(matchesSearch('brahms 7', ['Sinfonía n.º 3', 'Johannes Brahms', null])).toBe(false);
  });
});
