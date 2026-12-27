import { Component, inject, resource } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { PillButton } from '../../components/pill-button';
import { SpotifyApiService } from '../../services/spotify/spotify-api.service';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';

@Component({
  selector: 'app-spotify-account',
  imports: [ContentPanel, PillButton],
  template: `
    <app-content-panel heading="Cuenta">
      @if (!auth.isConfigured) {
        <p>Falta el Client ID de Spotify en <code>environment.ts</code>.</p>
      } @else if (!auth.isConnected()) {
        <p class="mb-5">Conectá tu cuenta para escuchar Spotify acá. Hace falta Premium.</p>
        <app-pill-button label="Conectar con Spotify" icon="link" (click)="auth.login()" />
      } @else {
        <p class="mb-5" role="status">
          @if (account.error()) {
            No pude hablar con Spotify. Fijate si hay internet.
          } @else if (account.hasValue()) {
            Conectado como {{ account.value().name }}.
          } @else {
            Conectando…
          }
        </p>
        <app-pill-button label="Desconectar" icon="link_off" (click)="auth.logout()" />
      }
    </app-content-panel>
  `,
})
export class SpotifyAccount {
  protected readonly auth = inject(SpotifyAuthService);
  private readonly api = inject(SpotifyApiService);

  protected readonly account = resource({
    params: () => this.auth.isConnected() || undefined,
    loader: () => this.api.getAccount(),
  });
}
