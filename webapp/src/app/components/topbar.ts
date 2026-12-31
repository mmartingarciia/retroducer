import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { ViewService } from '../services/view.service';
import { IS_NARROW } from '../utils/is-narrow';
import { SearchBar } from './search-bar';
import { ViewSwitch } from './view-switch';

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
        [placeholder]="isNarrow() ? 'Buscar' : view.current().search.placeholder"
        [label]="view.current().search.placeholder"
        [value]="query()"
        (valueChange)="search($event)"
      />
      @if (view.views.length > 1) {
        <app-view-switch
          [options]="view.views"
          [selected]="view.current().id"
          (selectedChange)="view.open($event)"
        />
      }
    </header>
  `,
})
export class Topbar {
  private readonly router = inject(Router);

  protected readonly view = inject(ViewService);
  protected readonly isNarrow = inject(IS_NARROW);
  protected readonly query = signal(this.queryIn(inject(Location).path()));

  constructor() {
    const subscription = this.router.events.subscribe((event) => {
      // Mientras se escribe manda el campo; al volver atrás o salir de la búsqueda, la dirección
      if (!(event instanceof NavigationStart)) return;
      const typing = this.view.isSearch(event.url) && event.navigationTrigger === 'imperative';
      if (!typing) this.query.set(this.queryIn(event.url));
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  }

  protected search(query: string) {
    this.query.set(query);
    this.router.navigate([this.view.current().search.path], {
      queryParams: { q: query || null },
      // Una sola entrada en el historial por búsqueda, no una por letra
      replaceUrl: this.view.isSearch(this.router.url),
    });
  }

  private queryIn(url: string): string {
    return this.view.isSearch(url) ? (this.router.parseUrl(url).queryParams['q'] ?? '') : '';
  }
}
