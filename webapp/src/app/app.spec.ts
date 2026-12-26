import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
    expect(links).toEqual(['Álbumes', 'Artistas', 'Temas', 'En el dispositivo']);

    const spotify = [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Spotify');
    expect(spotify?.disabled).toBe(true);
  });

  it('abre Álbumes al entrar', async () => {
    const harness = await RouterTestingHarness.create('/');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Álbumes');
  });
});
