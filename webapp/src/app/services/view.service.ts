import { Location } from '@angular/common';
import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

interface AppView {
  id: string;
  label: string;
  disabled?: boolean;
  /** Secciones del panel; la primera es la que se abre al entrar. */
  links: { path: string; label: string }[];
}

const VIEWS: AppView[] = [
  {
    id: 'local',
    label: 'Mi música',
    links: [
      { path: '/albums', label: 'Álbumes' },
      { path: '/artists', label: 'Artistas' },
      { path: '/tracks', label: 'Temas' },
    ],
  },
  {
    id: 'spotify',
    label: 'Spotify',
    links: [
      { path: '/spotify/playlists', label: 'Playlists' },
      { path: '/spotify/liked', label: 'Me gusta' },
      { path: '/spotify/albums', label: 'Álbumes' },
      { path: '/spotify/artists', label: 'Artistas' },
      { path: '/spotify/account', label: 'Cuenta' },
    ],
  },
  { id: 'device', label: 'Dispositivo', links: [{ path: '/device', label: 'Álbumes' }] },
];

/** Las vistas principales de la app y cuál está abierta, según la dirección. */
@Injectable({ providedIn: 'root' })
export class ViewService {
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: inject(Location).path() },
  );

  readonly views = VIEWS;
  readonly current = computed(
    () =>
      VIEWS.find((view) => view.links.some((link) => this.url().startsWith(link.path))) ?? VIEWS[0],
  );

  open(id: string) {
    const view = VIEWS.find((v) => v.id === id);
    if (view?.links.length) this.router.navigate([view.links[0].path]);
  }
}
