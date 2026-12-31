import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ContextMenuService } from '../services/context-menu.service';
import { Player } from '../services/player';
import type { Track } from '../types/track';
import { TrackList } from './track-list';

const track = (title: string, artist: string) =>
  ({ id: title, title, artist, composer: null, album: 'Disco', duration: 60 }) as Track;

describe('TrackList', () => {
  it('buscar solo cambia lo que se ve: la cola sigue con la lista completa', () => {
    const play = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: Player, useValue: { play, currentTrack: signal(null) } }],
    });
    const fixture = TestBed.createComponent(TrackList);
    const tracks = [track('Uno', 'Ana'), track('Canción', 'Beto'), track('Tres', 'Ana')];
    fixture.componentRef.setInput('tracks', tracks);
    fixture.componentRef.setInput('searchable', true);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const search = (text: string) => {
      const field = page.querySelector('input')!;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      return [...page.querySelectorAll<HTMLElement>('app-track-row')];
    };

    const rows = search('cancion');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('2');
    rows[0].click();
    expect(play).toHaveBeenCalledWith(tracks, 1);

    expect(search('disco')).toHaveLength(0);
    expect(page.textContent).toContain('Ningún tema coincide');
    expect(search('')).toHaveLength(3);
  });

  it('los tres puntos abren el menú sin reproducir el tema', () => {
    const play = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: Player, useValue: { play, currentTrack: signal(null) } }],
    });
    const fixture = TestBed.createComponent(TrackList);
    fixture.componentRef.setInput('tracks', [track('Uno', 'Ana')]);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    page.querySelector<HTMLElement>('[aria-label="Opciones de Uno"]')!.click();
    expect(TestBed.inject(ContextMenuService).current()?.menu.label).toBe('Uno');
    expect(play).not.toHaveBeenCalled();
  });

  it('ordenada, la cola sigue el orden que se ve', () => {
    const play = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: Player, useValue: { play, currentTrack: signal(null) } }],
    });
    const fixture = TestBed.createComponent(TrackList);
    const [uno, dos] = [track('Uno', 'Beto'), track('Dos', 'Ana')];
    fixture.componentRef.setInput('tracks', [uno, dos]);
    fixture.componentRef.setInput('sortable', true);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    page.querySelector<HTMLElement>('app-pill-button')!.click();
    fixture.detectChanges();
    expect(page.textContent).toContain('Orden: por artista');
    page.querySelector<HTMLElement>('app-track-row')!.click();
    expect(play).toHaveBeenCalledWith([dos, uno], 0);
  });

  it('muestra el compositor solo en la clásica y si no es el artista', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: Player, useValue: { currentTrack: signal(null) } }],
    });
    const fixture = TestBed.createComponent(TrackList);
    const by = (artist: string, composer: string | null, albumArtist: string) => ({
      ...track('Tema', artist),
      composer,
      albumArtist,
    });
    fixture.componentRef.setInput('showAlbum', true);
    fixture.componentRef.setInput('tracks', [
      by('Orquesta', 'Brahms', 'Brahms'),
      by('Brahms', 'Brahms', 'Brahms'),
      by('Arctic Monkeys', 'Alex Turner', 'Arctic Monkeys'),
      by('Arctic Monkeys', null, 'Arctic Monkeys'),
    ]);
    fixture.detectChanges();

    const rows = [...(fixture.nativeElement as HTMLElement).querySelectorAll('app-track-row')];
    const shows = (text: string) => rows.map((row) => row.textContent!.includes(text));
    expect(shows('Brahms · Disco')).toEqual([true, false, false, false]);
    expect(shows('Alex Turner')).toEqual([false, false, false, false]);
  });
});
