import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import { Playlists } from './playlists';

const playlist = (title: string, isMine: boolean, canOpen: boolean) => ({
  id: title,
  title,
  owner: 'alguien',
  cover: null,
  link: null,
  isMine,
  canOpen,
});

describe('Playlists', () => {
  it('muestra primero las mías y al final las apagadas, sin cambiar el orden de cada grupo', () => {
    const items = [
      playlist('Apagada', false, false),
      playlist('Zamba', true, true),
      playlist('Ajena', false, true),
      playlist('Asado', true, true),
    ];
    const playlists = {
      items: signal(items),
      loading: signal(false),
      error: signal(null),
      load() {},
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: SpotifyAuthService, useValue: { isConnected: signal(true) } },
        { provide: SpotifyLibraryService, useValue: { playlists } },
      ],
    });
    const fixture = TestBed.createComponent(Playlists);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent!;
    expect(text).toContain('Orden: mías primero');
    const places = ['Zamba', 'Asado', 'Ajena', 'Apagada'].map((title) => text.indexOf(title));
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(places[0]).toBeGreaterThan(-1);
  });
});
