import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ViewSwitch, type ViewOption } from './view-switch';

@Component({
  selector: 'app-topbar',
  imports: [RouterLink, ViewSwitch],
  template: `
    <header class="flex flex-wrap items-center gap-x-10 gap-y-3 px-5 py-5 md:px-9 md:py-6">
      <a routerLink="/" class="font-title text-3xl md:text-4xl">Retroducer</a>
      <app-view-switch [options]="views" selected="local" />
    </header>
  `,
})
export class Topbar {
  protected readonly views: ViewOption[] = [
    { id: 'local', label: 'Mi música' },
    { id: 'spotify', label: 'Spotify', disabled: true },
  ];
}
