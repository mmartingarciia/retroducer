import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import type { AlbumInfo } from '../types/album';
import { AlbumTracksService } from './album-tracks.service';
import { SpotifyLibraryService } from './spotify/spotify-library.service';

describe('AlbumTracksService', () => {
  const album = { id: 'al', source: 'spotify' } as AlbumInfo;

  function setup(found: object[]) {
    const load = vi.fn(async () => {});
    const navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SpotifyLibraryService,
          useValue: { album: () => ({ load, items: () => found }) },
        },
        { provide: Router, useValue: { navigate } },
      ],
    });
    return { service: TestBed.inject(AlbumTracksService), load, navigate, run: vi.fn() };
  }

  it('usa los temas que ya trae sin pedir nada', () => {
    const { service, load, run } = setup([]);
    service.use({ ...album, tracks: [] }, run);
    expect(run).toHaveBeenCalledWith([]);
    expect(load).not.toHaveBeenCalled();
  });

  it('si no los trae los pide', async () => {
    const tracks = [{ id: 't' }];
    const { service, run } = setup([{ tracks }]);
    await service.use(album, run);
    expect(run).toHaveBeenCalledWith(tracks);
  });

  it('si no los consigue abre el álbum, que dice qué pasó', async () => {
    const { service, run, navigate } = setup([]);
    await service.use(album, run);
    expect(run).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/spotify/albums', 'al']);
  });
});
