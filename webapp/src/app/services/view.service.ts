import { Location } from '@angular/common';
import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { IS_REMOTE } from '../utils/is-remote';

interface AppView {
  id: string;
  label: string;
  disabled?: boolean;
  search: { path: string; placeholder: string };
  /** Secciones del panel; la primera es la que se abre al entrar. */
  links: { path: string; label: string }[];
}

const LOCAL_SEARCH = { path: '/search', placeholder: 'Buscar en mi música' };

const VIEWS: AppView[] = [
  {
    id: 'local',
    label: 'Mi música',
    search: LOCAL_SEARCH,
    links: [
      { path: '/albums', label: 'Álbumes' },
      { path: '/artists', label: 'Artistas' },
      { path: '/tracks', label: 'Temas' },
    ],
  },
  {
    id: 'spotify',
    label: 'Spotify',
    search: { path: '/spotify/search', placeholder: 'Buscar en Spotify' },
    links: [
      { path: '/spotify/playlists', label: 'Playlists' },
      { path: '/spotify/liked', label: 'Me gusta' },
      { path: '/spotify/albums', label: 'Álbumes' },
      { path: '/spotify/artists', label: 'Artistas' },
      { path: '/spotify/account', label: 'Cuenta' },
    ],
  },
  {
    id: 'device',
    label: 'Dispositivo',
    // Busca en tu música, que es lo que se le puede pasar
    search: LOCAL_SEARCH,
    links: [{ path: '/device', label: 'Álbumes' }],
  },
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

  /** Desde otro aparato solo se controla la música: ni la cuenta de Spotify ni el reproductor. */
  readonly views = inject(IS_REMOTE) ? VIEWS.filter(({ id }) => id === 'local') : VIEWS;
  readonly current = computed(
    () =>
      this.views.find((view) =>
        [view.search, ...view.links].some(({ path }) => this.url().startsWith(path)),
      ) ?? this.views[0],
  );

  isSearch(url: string): boolean {
    return VIEWS.some((view) => view.search.path === url.split('?')[0]);
  }

  open(id: string) {
    const view = VIEWS.find((v) => v.id === id);
    if (view?.links.length) this.router.navigate([view.links[0].path]);
  }
}
