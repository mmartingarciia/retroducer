import { Component, computed, input } from '@angular/core';
import type { Track } from '../types/track';
import { formatTime } from '../utils/format-time';

/** Fila de un tema. El clic se escucha directo en <app-track-row>. */
@Component({
  selector: 'app-track-row',
  // Las filas que no se ven no se dibujan: hay listas de miles de temas
  host: { class: 'block [content-visibility:auto] [contain-intrinsic-size:auto_4.5rem]' },
  template: `
    <button
      type="button"
      class="flex w-full items-center gap-4 border-b border-rule px-2 py-3 text-left hover:bg-rule/50"
      [class.text-terracotta]="active()"
      [attr.aria-current]="active() || null"
    >
      <span class="w-7 shrink-0 text-right tabular-nums" [class.text-muted]="!active()">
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
        <span class="w-12 shrink-0 text-right tabular-nums text-muted">{{ time() }}</span>
      }
    </button>
  `,
})
export class TrackRow {
  readonly track = input.required<Track>();
  readonly position = input.required<number>();
  readonly subtitle = input<string | null>(null);
  readonly active = input(false);
  readonly showArtist = input(true);
  readonly showTime = input(true);

  protected readonly time = computed(() => formatTime(this.track().duration));
}
