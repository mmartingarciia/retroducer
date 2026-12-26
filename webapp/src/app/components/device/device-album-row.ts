import { Component, computed, input, output, signal } from '@angular/core';
import type { DeviceAlbum } from '../../types/device';
import { countLabel } from '../../utils/count-label';
import { formatBytes } from '../../utils/format-bytes';
import { Cover } from '../cover';
import { PillButton } from '../pill-button';

/** Álbum guardado en el dispositivo. Borrarlo pide confirmación en la misma fila. */
@Component({
  selector: 'app-device-album-row',
  imports: [Cover, PillButton],
  host: { class: 'flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-rule py-3' },
  template: `
    <app-cover [album]="{ id: album().id, cover: cover() }" class="w-16 shrink-0" />
    <div class="min-w-0 flex-1">
      <p class="truncate text-lg font-semibold">{{ album().title }}</p>
      <p class="truncate text-muted">{{ album().artist }}</p>
      <p class="text-muted">{{ detail() }}</p>
    </div>
    @if (confirming()) {
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-semibold">¿Borrarlo del dispositivo?</span>
        <app-pill-button label="Borrar" (click)="remove.emit()" />
        <app-pill-button label="Cancelar" (click)="confirming.set(false)" />
      </div>
    } @else {
      <app-pill-button icon="delete" label="Borrar" (click)="confirming.set(true)" />
    }
  `,
})
export class DeviceAlbumRow {
  readonly album = input.required<DeviceAlbum>();
  readonly cover = input<string | null>(null);
  readonly remove = output();

  protected readonly confirming = signal(false);
  protected readonly detail = computed(
    () => `${countLabel(this.album().trackCount, 'tema')}, ${formatBytes(this.album().sizeBytes)}`,
  );
}
