import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SpotifyApiService } from '../../services/spotify/spotify-api.service';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import { SpotifySearch } from './search';

const list = (items: object[]) => ({
  items: signal(items),
  loading: signal(false),
  load: vi.fn(),
});
const playlist = (id: string, title: string) => ({ id, title, cover: null, link: null });
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('SpotifySearch', () => {
  it('muestra primero lo tuyo, no lo repite, y espera a que se deje de escribir', async () => {
    const search = vi.fn(async () => ({
      tracks: [],
      albums: [],
      playlists: [playlist('mia', 'Rock mío'), playlist('ajena', 'Rock ajeno')],
    }));
    TestBed.configureTestingModule({
      providers: [
        { provide: SpotifyApiService, useValue: { search, describe: String } },
        {
          provide: SpotifyAuthService,
          useValue: { isConnected: signal(true), isConfigured: true },
        },
        {
          provide: SpotifyLibraryService,
          useValue: {
            playlists: list([playlist('mia', 'Rock mío'), playlist('otra', 'Jazz')]),
            albums: list([]),
            likedTracks: list([]),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(SpotifySearch);
    fixture.componentRef.setInput('q', 'ro');
    fixture.detectChanges();
    await wait(50);
    fixture.componentRef.setInput('q', 'rock');
    fixture.detectChanges();
    await wait(600);
    fixture.detectChanges();

    expect(search).toHaveBeenCalledOnce();
    expect(search).toHaveBeenCalledWith('rock');
    const text = (fixture.nativeElement as HTMLElement).textContent!;
    expect(text.match(/Rock mío/g)).toHaveLength(1);
    expect(text.indexOf('Rock mío')).toBeLessThan(text.indexOf('En todo Spotify'));
    expect(text).toContain('Rock ajeno');
    expect(text).not.toContain('Jazz');
  });
});
