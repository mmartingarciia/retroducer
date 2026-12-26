import { Component, DestroyRef, computed, inject, input } from '@angular/core';
import { DeviceService } from '../../services/device.service';
import { PillButton } from '../pill-button';

/** Pasa un álbum al dispositivo y cuenta cómo va. */
@Component({
  selector: 'app-send-to-device',
  imports: [PillButton],
  template: `
    <app-pill-button
      [icon]="view().icon"
      [label]="view().label"
      [disabled]="!view().canSend"
      (click)="send()"
    />
  `,
})
export class SendToDevice {
  private readonly device = inject(DeviceService);
  readonly albumId = input.required<string>();

  protected readonly view = computed(() => {
    const state = this.device.state();
    const transfer = state?.transfers.find((t) => t.albumId === this.albumId());

    if (transfer?.state === 'waiting') {
      return { icon: 'schedule', label: 'En espera', canSend: false };
    }
    if (transfer?.state === 'sending') {
      const label = `Pasando ${transfer.sent} de ${transfer.total}`;
      return { icon: 'sync', label, canSend: false };
    }
    if (state?.albums.some((a) => a.id === this.albumId())) {
      return { icon: 'check', label: 'En el dispositivo', canSend: false };
    }
    if (transfer?.state === 'failed') {
      return { icon: 'refresh', label: 'Reintentar', canSend: this.device.connected() };
    }
    return { icon: 'upload', label: 'Pasar al dispositivo', canSend: this.device.connected() };
  });

  constructor() {
    this.device.watch(inject(DestroyRef));
  }

  protected send() {
    if (this.view().canSend) this.device.send(this.albumId());
  }
}
