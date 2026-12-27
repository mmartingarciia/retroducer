import { Component, inject, input } from '@angular/core';
import type { RemoteList } from '../../services/spotify/remote-list';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { PillButton } from '../pill-button';
import { ConnectFirst } from './connect-first';

/** Avisa si falta conectar la cuenta, o si la lista está llegando, falló o está vacía. */
@Component({
  selector: 'app-list-status',
  imports: [ConnectFirst, PillButton],
  template: `
    @if (!auth.isConnected()) {
      <app-connect-first />
    } @else if (list().error(); as error) {
      <p role="alert" class="mb-4">{{ error }}</p>
      <app-pill-button class="mb-6" label="Reintentar" icon="refresh" (click)="list().load()" />
    } @else if (list().loading()) {
      <p role="status" class="mb-6 text-muted">Trayendo de Spotify… {{ list().items().length }}</p>
    } @else if (!list().items().length) {
      <p>{{ empty() }}</p>
    }
  `,
})
export class ListStatus {
  protected readonly auth = inject(SpotifyAuthService);
  readonly list = input.required<RemoteList<unknown>>();
  /** Lo que dice cuando no hay nada. */
  readonly empty = input.required<string>();
}
