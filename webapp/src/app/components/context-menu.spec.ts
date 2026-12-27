import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AlbumMenu } from '../directives/album-menu';
import { PlayerService } from '../services/player.service';
import type { Album } from '../types/album';
import { ContextMenu } from './context-menu';

@Component({
  imports: [AlbumMenu, ContextMenu],
  template: `<p [appAlbumMenu]="album"></p>
    <app-context-menu />`,
})
class Host {
  album: Album = {
    source: 'local',
    id: 'a',
    title: 'Peer Gynt',
    artist: 'Grieg',
    year: null,
    cover: null,
    tracks: [],
  };
}

async function setup() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const rightClick = async (pointerType: string) => {
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    page.querySelector('p')!.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };
  return { fixture, page, rightClick };
}

describe('Menú de clic derecho', () => {
  it('muestra las opciones del álbum, ejecuta la elegida y se cierra', async () => {
    const { fixture, page, rightClick } = await setup();
    expect((await rightClick('mouse')).defaultPrevented).toBe(true);
    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.url.endsWith('/api/device'))
      .flush({ connected: false, freeBytes: 0, totalBytes: 0, albums: [], transfers: [] });
    await fixture.whenStable();

    const buttons = [...page.querySelectorAll<HTMLButtonElement>('[role=menuitem]')];
    const find = (label: string) => buttons.find((b) => b.textContent?.includes(label))!;
    expect(buttons.length).toBe(5);
    expect(find('Pasar al dispositivo').disabled).toBe(true);

    const add = vi.spyOn(TestBed.inject(PlayerService), 'addToQueue');
    find('Agregar a la cola').click();
    await fixture.whenStable();
    expect(add).toHaveBeenCalledOnce();
    expect(page.querySelector('[role=menu]')).toBeNull();
  });

  it('no aparece al mantener apretado en el celular', async () => {
    const { page, rightClick } = await setup();
    expect((await rightClick('touch')).defaultPrevented).toBe(false);
    expect(page.querySelector('[role=menu]')).toBeNull();
  });
});
