import { Component, DestroyRef, computed, inject, input } from '@angular/core';
import { DeviceService } from '../../services/device.service';
import { deviceAlbumStatus } from '../../utils/device-album-status';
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

  protected readonly view = computed(() => deviceAlbumStatus(this.device.state(), this.albumId()));

  constructor() {
    this.device.watch(inject(DestroyRef));
  }

  protected send() {
    if (this.view().canSend) this.device.send(this.albumId());
  }
}
