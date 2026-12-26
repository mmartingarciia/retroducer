import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BackgroundArt } from '../components/background-art';
import { NavLink } from '../components/nav-link';
import { PlayerBar } from '../components/player/player-bar';
import { SidePanel } from '../components/side-panel';
import { Topbar } from '../components/topbar';
import { ScrollMemory } from '../directives/scroll-memory';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, BackgroundArt, NavLink, PlayerBar, ScrollMemory, SidePanel, Topbar],
  template: `
    <div class="relative isolate flex h-dvh flex-col overflow-hidden bg-mustard font-sans text-ink">
      <app-background-art class="absolute inset-0 -z-10" />

      <app-topbar />

      <div class="flex min-h-0 flex-1 flex-col gap-3 px-3 md:flex-row md:gap-6 md:px-9">
        <app-side-panel heading="Mi música" class="md:w-60 md:shrink-0">
          @for (link of links; track link.path) {
            <app-nav-link [path]="link.path" [label]="link.label" />
          }
        </app-side-panel>

        <main
          appScrollMemory
          class="min-h-0 min-w-0 flex-1 overflow-y-auto rounded-t-panel [scrollbar-color:theme(colors.maroon)_transparent]"
        >
          <router-outlet />
        </main>
      </div>

      <app-player-bar />
    </div>
  `,
})
export class AppLayout {
  protected readonly links = [
    { path: '/albums', label: 'Álbumes' },
    { path: '/artists', label: 'Artistas' },
    { path: '/tracks', label: 'Temas' },
    { path: '/sync', label: 'En el dispositivo' },
  ];
}
