import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SpotifyApiService } from './spotify-api.service';
import { SpotifyAuthService } from './spotify-auth.service';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const album = {
  id: 'al',
  name: 'Disco',
  artists: [{ name: 'A' }, { name: 'B' }],
  release_date: '1977-05-01',
  images: [{ url: 'grande' }, { url: 'mediana' }, { url: 'chica' }],
  external_urls: { spotify: 'https://open.spotify.com/album/al' },
};
const track = (name: string, extra = {}) => ({
  type: 'track',
  uri: `spotify:track:${name}`,
  name,
  is_local: false,
  duration_ms: 61_000,
  track_number: 1,
  external_urls: {},
  artists: [{ name: 'A' }],
  ...extra,
});

describe('SpotifyApiService', () => {
  let api: SpotifyApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SpotifyAuthService, useValue: { getAccessToken: async () => 'token' } },
      ],
    });
    api = TestBed.inject(SpotifyApiService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  /** Contesta los pedidos a medida que llegan. Un número es un error con ese código. */
  async function collect<T>(pages: AsyncIterable<T[]>, answers: Record<string, object | number>) {
    let finished = false;
    const all: T[] = [];
    const reading = (async () => {
      for await (const page of pages) all.push(...page);
    })().finally(() => (finished = true));
    while (!finished) {
      await settle();
      for (const request of http.match(() => true)) {
        const path = request.request.url.replace('https://api.spotify.com/v1', '');
        const answer = answers[path];
        if (answer === undefined) throw new Error(`Pedido inesperado: ${path}`);
        if (typeof answer === 'number') request.flush({}, { status: answer, statusText: 'Error' });
        else request.flush(answer);
      }
    }
    await reading;
    return all;
  }

  it('apaga solo las playlists ajenas que Spotify no entrega', async () => {
    const playlist = (id: string, owner: string, collaborative = false) => ({
      id,
      name: id,
      collaborative,
      owner: { id: owner, display_name: null },
      images: null,
      external_urls: {},
    });
    const playlists = await collect(api.getPlaylists(), {
      '/me': { id: 'yo', display_name: 'Yo' },
      '/me/playlists?limit=50&offset=0': {
        items: [
          playlist('mia', 'yo'),
          playlist('compartida', 'otro', true),
          playlist('ajena', 'otro'),
          playlist('editorial', 'spotify'),
        ],
        next: null,
      },
      '/playlists/ajena/items?limit=1': { items: [], next: null },
      '/playlists/editorial/items?limit=1': 404,
    });
    expect(playlists.map((p) => [p.id, p.isMine, p.canOpen])).toEqual([
      ['mia', true, true],
      ['compartida', false, true],
      ['ajena', false, true],
      ['editorial', false, false],
    ]);
  });

  it('de una playlist trae todas las páginas y saltea lo que no se puede reproducir', async () => {
    const tracks = await collect(api.getPlaylistTracks('p'), {
      '/playlists/p/items?limit=50&offset=0': {
        items: [
          { item: track('uno', { album }) },
          { item: null },
          { item: track('local', { album, is_local: true }) },
          { item: track('baja', { album, is_playable: false }) },
          { item: { type: 'episode', name: 'episodio' } },
        ],
        next: 'hay más',
      },
      '/playlists/p/items?limit=50&offset=50': {
        items: [{ added_at: '2026-01-02T00:00:00Z', item: track('dos', { album }) }],
        next: null,
      },
    });
    expect(tracks.map((t) => t.title)).toEqual(['uno', 'dos']);
    expect(tracks[1].addedAt).toBe('2026-01-02T00:00:00Z');
  });

  it('completa los álbumes largos y les pone sus datos a los temas', async () => {
    const albums = await collect(api.getSavedAlbums(), {
      '/me/albums?limit=50&offset=0': {
        items: [{ album: { ...album, tracks: { items: [track('uno')], next: 'hay más' } } }],
        next: null,
      },
      '/albums/al/tracks?limit=50&offset=0': { items: [track('uno'), track('dos')], next: null },
    });
    expect(albums[0]).toMatchObject({ title: 'Disco', artist: 'A, B', year: 1977 });
    expect(albums[0].tracks[1]).toMatchObject({
      title: 'dos',
      album: 'Disco',
      cover: 'mediana',
      duration: 61,
    });
  });

  it('trae todos los artistas seguidos, desde el último de cada página', async () => {
    const artist = (id: string) => ({ id, name: id, external_urls: {} });
    const artists = await collect(api.getFollowedArtists(), {
      '/me/following?type=artist&limit=50': {
        artists: { items: [artist('a'), artist('b')], next: 'hay más', cursors: { after: 'b' } },
      },
      '/me/following?type=artist&limit=50&after=b': {
        artists: { items: [artist('c')], next: null, cursors: { after: null } },
      },
    });
    expect(artists.map((a) => a.name)).toEqual(['a', 'b', 'c']);
  });

  it('avisa que hay que reconectar si a la sesión le falta un permiso', async () => {
    const reading = api.getFollowedArtists().next();
    await settle();
    http
      .expectOne(() => true)
      .flush(
        { error: { status: 403, message: 'Insufficient client scope' } },
        { status: 403, statusText: 'Forbidden' },
      );
    const error = await reading.catch((reason) => reason);
    expect(api.describe(error)).toContain('volvé a conectar');
  });

  it('busca en todo Spotify y saltea los resultados vacíos', async () => {
    const searching = api.search('la & el');
    await settle();
    http
      .expectOne((request) => request.url.endsWith('&limit=10&q=la%20%26%20el'))
      .flush({
        tracks: { items: [track('uno', { album })], next: null },
        albums: { items: [album, null], next: null },
        playlists: { items: [null], next: null },
      });
    const results = await searching;
    expect(results.tracks.map((t) => t.title)).toEqual(['uno']);
    expect(results.albums.map((a) => [a.title, a.tracks])).toEqual([['Disco', undefined]]);
    expect(results.playlists).toEqual([]);
  });
});
