import { Component, DestroyRef, inject, input, output } from '@angular/core';
import type { Album } from '../types/album';
import { Cover } from './cover';
import { MenuButton } from './menu-button';
import { PlayButton } from './play-button';

const DOUBLE_CLICK_MS = 250;

/** Un clic abre el álbum; doble clic o el botón de play lo ponen a sonar. */
@Component({
  selector: 'app-album-card',
  imports: [Cover, MenuButton, PlayButton],
  host: { class: 'group relative block' },
  template: `
    <button type="button" class="block w-full text-left" (click)="onClick($event)">
      <app-cover [album]="album()" />
      <span class="mt-2 block" [class]="hasMenu() ? '[@media(hover:none)]:pr-9' : ''">
        <span class="block truncate text-lg font-semibold leading-snug" [title]="album().title">
          {{ album().title }}
        </span>
        <span class="block truncate text-muted">{{ album().artist }}</span>
      </span>
    </button>

    <!-- Misma caja que la tapa, para apoyar el botón en su esquina -->
    <div
      class="pointer-events-none absolute inset-x-0 top-0 flex aspect-square items-end justify-end p-2"
    >
      <app-play-button
        class="pointer-events-auto rounded-full opacity-0 ring-4 ring-cream transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
        [label]="'Reproducir ' + album().title"
        [small]="true"
        (click)="play.emit()"
      />
    </div>

    @if (hasMenu()) {
      <app-menu-button class="absolute -right-2 bottom-1" [name]="album().title" />
    }
  `,
})
export class AlbumCard {
  readonly album = input.required<Pick<Album, 'id' | 'title' | 'artist' | 'cover'>>();
  /** Si la tarjeta tiene menú: agrega los tres puntos. */
  readonly hasMenu = input(false);
  readonly open = output<void>();
  readonly play = output<void>();

  private pendingOpen?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.pendingOpen));
  }

  protected onClick(event: MouseEvent) {
    clearTimeout(this.pendingOpen);
    // detail cuenta los clics seguidos; con el teclado vale 0
    if (event.detail === 0) this.open.emit();
    else if (event.detail === 1) {
      this.pendingOpen = setTimeout(() => this.open.emit(), DOUBLE_CLICK_MS);
    } else if (event.detail === 2) this.play.emit();
  }
}
