import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ContentPanel } from '../../components/content-panel';
import { PillButton } from '../../components/pill-button';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';

/** Adonde vuelve Spotify después de pedir permiso. */
@Component({
  selector: 'app-callback',
  imports: [ContentPanel, PillButton],
  template: `
    <app-content-panel heading="Spotify">
      @if (failed()) {
        <p role="alert" class="mb-5">No se pudo conectar la cuenta.</p>
        <app-pill-button label="Probar de nuevo" icon="refresh" (click)="auth.login()" />
      } @else {
        <p>Conectando…</p>
      }
    </app-content-panel>
  `,
})
export class Callback implements OnInit {
  protected readonly auth = inject(SpotifyAuthService);
  private readonly router = inject(Router);

  /** Vienen de la dirección. Si se rechaza el permiso, no hay code. */
  readonly code = input<string>();
  readonly state = input<string>();

  protected readonly failed = signal(false);

  async ngOnInit() {
    try {
      await this.auth.finishLogin(this.code() ?? '', this.state() ?? '');
      // Sin dejar /callback en el historial: el código sirve una sola vez
      await this.router.navigate(['/spotify/account'], { replaceUrl: true });
    } catch {
      this.failed.set(true);
    }
  }
}
