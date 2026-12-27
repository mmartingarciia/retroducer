import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SpotifyAuthService } from './spotify-auth.service';

const TOKEN_URL = 'https://accounts.spotify.com/api/token';

describe('SpotifyAuthService', () => {
  let http: HttpTestingController;

  function create(refreshToken?: string) {
    if (refreshToken) localStorage.setItem('spotify_refresh_token', refreshToken);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(SpotifyAuthService);
  }

  beforeEach(() => {
    // El entorno de las pruebas no trae uno
    const saved = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    });
  });
  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
  });

  it('conecta la cuenta con el código que manda Spotify', async () => {
    const auth = create();
    const url = new URL(await auth.authorizeUrl());
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');

    const finished = auth.finishLogin('codigo', url.searchParams.get('state')!);
    const request = http.expectOne(TOKEN_URL);
    expect(request.request.body.get('code')).toBe('codigo');
    expect(request.request.body.has('client_secret')).toBe(false);
    request.flush({ access_token: 'a', expires_in: 3600, refresh_token: 'r' });
    await finished;

    expect(auth.isConnected()).toBe(true);
    expect(await auth.getAccessToken()).toBe('a');
  });

  it('rechaza una respuesta que no pidió', async () => {
    const auth = create();
    await auth.authorizeUrl();
    await expect(auth.finishLogin('codigo', 'otro')).rejects.toThrow();
    expect(auth.isConnected()).toBe(false);
  });

  it('renueva una sola vez aunque se pida varias a la vez, y guarda el token nuevo', async () => {
    const auth = create('viejo');
    const tokens = Promise.all([auth.getAccessToken(), auth.getAccessToken()]);
    http
      .expectOne(TOKEN_URL)
      .flush({ access_token: 'a', expires_in: 3600, refresh_token: 'nuevo' });
    expect(await tokens).toEqual(['a', 'a']);
    expect(localStorage.getItem('spotify_refresh_token')).toBe('nuevo');
  });

  it('se desconecta si Spotify ya no acepta la sesión, pero no por falta de internet', async () => {
    const auth = create('r');
    const offline = auth.getAccessToken();
    http.expectOne(TOKEN_URL).error(new ProgressEvent('error'));
    await expect(offline).rejects.toBeTruthy();
    expect(auth.isConnected()).toBe(true);

    const expired = auth.getAccessToken();
    http.expectOne(TOKEN_URL).flush({}, { status: 400, statusText: 'Bad Request' });
    await expect(expired).rejects.toBeTruthy();
    expect(auth.isConnected()).toBe(false);
  });
});
