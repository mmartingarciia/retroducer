import { Component, DestroyRef, computed, inject } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { DeviceAlbumRow } from '../../components/device/device-album-row';
import { StorageBar } from '../../components/device/storage-bar';
import { TransferRow } from '../../components/device/transfer-row';
import { DeviceService } from '../../services/device.service';
import { LocalAudioService } from '../../services/local-audio.service';

@Component({
  selector: 'app-device',
  imports: [ContentPanel, DeviceAlbumRow, StorageBar, TransferRow],
  template: `
    <app-content-panel heading="Dispositivo">
      @if (device.state(); as state) {
        @if (state.connected) {
          <app-storage-bar
            class="mb-8 max-w-md"
            [freeBytes]="state.freeBytes"
            [totalBytes]="state.totalBytes"
          />
        } @else {
          <p class="mb-8 text-lg">
            No encuentro el dispositivo. Fijate que esté prendido y en la misma red que la compu.
          </p>
        }

        @if (device.error(); as error) {
          <p role="alert" class="mb-6 font-semibold text-terracotta">{{ error }}</p>
        }

        @if (state.transfers.length) {
          <h2 class="font-title text-2xl">Pasando</h2>
          <div class="mb-8">
            @for (transfer of state.transfers; track transfer.albumId) {
              <app-transfer-row [transfer]="transfer" (retry)="device.send(transfer.albumId)" />
            }
          </div>
        }

        @if (state.connected) {
          <h2 class="font-title text-2xl">Álbumes</h2>
          @for (album of state.albums; track album.id) {
            <app-device-album-row
              [album]="album"
              [cover]="covers().get(album.id) ?? null"
              (remove)="device.remove(album.id)"
            />
          } @empty {
            <p class="mt-3">
              Todavía no hay álbumes. Entrá a uno en Mi música y tocá "Pasar al dispositivo".
            </p>
          }
        }
      } @else {
        <p>Buscando el dispositivo…</p>
      }
    </app-content-panel>
  `,
})
export class Device {
  protected readonly device = inject(DeviceService);
  private readonly library = inject(LocalAudioService);

  /** Las tapas no están en el aparato: salen de la biblioteca. */
  protected readonly covers = computed(
    () => new Map(this.library.albums().map((album) => [album.id, album.cover])),
  );

  constructor() {
    this.library.load();
    this.device.watch(inject(DestroyRef));
  }
}
