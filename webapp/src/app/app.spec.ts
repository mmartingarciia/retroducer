import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('muestra las secciones de Mi música y deja Spotify deshabilitado', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    const links = [...page.querySelectorAll('nav a')].map((a) => a.textContent?.trim());
    expect(links).toEqual(['Álbumes', 'Artistas', 'Temas']);

    const spotify = [...page.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Spotify',
    );
    expect(spotify?.disabled).toBe(true);
  });

  it('en Dispositivo cambia el panel y avisa si no lo encuentra', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/device');
    await fixture.whenStable();
    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.url.endsWith('/api/device'))
      .flush({ connected: false, freeBytes: 0, totalBytes: 0, albums: [], transfers: [] });
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('nav h2')?.textContent).toBe('Dispositivo');
    expect(page.querySelector('main')?.textContent).toContain('No encuentro el dispositivo');
  });

  it('abre Álbumes al entrar', async () => {
    const harness = await RouterTestingHarness.create('/');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Álbumes');
  });
});
