import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { ViewService } from '../services/view.service';
import { SearchBar } from './search-bar';
import { ViewSwitch } from './view-switch';

const SEARCH_PATH = '/search';

@Component({
  selector: 'app-topbar',
  imports: [RouterLink, SearchBar, ViewSwitch],
  template: `
    <header
      class="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-5 md:gap-x-10 md:px-9 md:py-6"
    >
      <a routerLink="/" class="font-title text-3xl md:text-4xl">Retroducer</a>
      <app-search-bar
        class="min-w-0 flex-1 md:order-last md:ml-auto md:max-w-80"
        placeholder="Buscar en mi música"
        [value]="query()"
        (valueChange)="search($event)"
      />
      <app-view-switch
        [options]="view.views"
        [selected]="view.current().id"
        (selectedChange)="view.open($event)"
      />
    </header>
  `,
})
export class Topbar {
  private readonly router = inject(Router);

  protected readonly view = inject(ViewService);
  protected readonly query = signal(this.queryIn(inject(Location).path()));

  constructor() {
    const subscription = this.router.events.subscribe((event) => {
      // Mientras se escribe manda el campo; al volver atrás o salir de la búsqueda, la dirección
      if (!(event instanceof NavigationStart)) return;
      const typing = this.isSearch(event.url) && event.navigationTrigger === 'imperative';
      if (!typing) this.query.set(this.queryIn(event.url));
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  }

  protected search(query: string) {
    this.query.set(query);
    this.router.navigate([SEARCH_PATH], {
      queryParams: { q: query || null },
      // Una sola entrada en el historial por búsqueda, no una por letra
      replaceUrl: this.isSearch(this.router.url),
    });
  }

  private isSearch(url: string) {
    return url.split('?')[0] === SEARCH_PATH;
  }

  private queryIn(url: string): string {
    return this.isSearch(url) ? (this.router.parseUrl(url).queryParams['q'] ?? '') : '';
  }
}
