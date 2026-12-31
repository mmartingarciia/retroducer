import { Component, computed, input } from '@angular/core';
import type { Track } from '../types/track';
import { formatTime } from '../utils/format-time';
import { MenuButton } from './menu-button';

/** Fila de un tema. El clic se escucha directo en <app-track-row>. */
@Component({
  selector: 'app-track-row',
  imports: [MenuButton],
  // Las filas que no se ven no se dibujan: hay listas de miles de temas
  host: {
    class:
      'flex items-center border-b border-rule hover:bg-rule/50 [content-visibility:auto] [contain-intrinsic-size:auto_4.5rem]',
  },
  template: `
    <button
      type="button"
      class="flex min-w-0 flex-1 items-center gap-3 py-3 text-left md:gap-4 md:px-2"
      [class.text-terracotta]="active()"
      [attr.aria-current]="active() || null"
    >
      <span class="min-w-6 shrink-0 text-right md:w-7 tabular-nums" [class.text-muted]="!active()">
        {{ position() }}
      </span>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-lg font-semibold">{{ track().title }}</span>
        @if (subtitle(); as subtitle) {
          <span class="block truncate text-muted">
            <!-- En pantallas angostas no entra la columna del artista -->
            @if (showArtist()) {
              <span class="md:hidden">{{ track().artist }} · </span>
            }
            {{ subtitle }}
          </span>
        }
      </span>
      @if (showArtist()) {
        <span class="hidden max-w-[40%] truncate text-muted md:block">{{ track().artist }}</span>
      }
      @if (showTime()) {
        <span class="shrink-0 text-right md:w-12 tabular-nums text-muted">{{ time() }}</span>
      }
    </button>
    @if (hasMenu()) {
      <app-menu-button class="-mr-3" [name]="track().title" />
    }
  `,
})
export class TrackRow {
  readonly track = input.required<Track>();
  readonly position = input.required<number>();
  readonly subtitle = input<string | null>(null);
  readonly active = input(false);
  readonly showArtist = input(true);
  readonly showTime = input(true);
  /** Si la fila tiene menú: agrega los tres puntos. */
  readonly hasMenu = input(false);

  protected readonly time = computed(() => formatTime(this.track().duration));
}
