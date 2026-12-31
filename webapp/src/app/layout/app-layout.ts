import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BackgroundArt } from '../components/background-art';
import { ContextMenu } from '../components/context-menu';
import { NavLink } from '../components/nav-link';
import { PlayerBar } from '../components/player/player-bar';
import { RemoteStatus } from '../components/player/remote-status';
import { SidePanel } from '../components/side-panel';
import { Topbar } from '../components/topbar';
import { ScrollMemory } from '../directives/scroll-memory';
import { ViewService } from '../services/view.service';
import { IS_REMOTE } from '../utils/is-remote';

@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    BackgroundArt,
    ContextMenu,
    NavLink,
    PlayerBar,
    RemoteStatus,
    ScrollMemory,
    SidePanel,
    Topbar,
  ],
  template: `
    <div class="relative isolate flex h-dvh flex-col overflow-hidden bg-mustard font-sans text-ink">
      <app-background-art class="absolute inset-0 -z-10" />

      <app-topbar />

      <div class="flex min-h-0 flex-1 flex-col gap-3 px-3 md:flex-row md:gap-6 md:px-9">
        <app-side-panel [heading]="view.current().label" class="md:w-60 md:shrink-0">
          @for (link of view.current().links; track link.path) {
            <app-nav-link [path]="link.path" [label]="link.label" />
          }
        </app-side-panel>

        <main
          appScrollMemory
          class="min-h-0 min-w-0 flex-1 overflow-y-auto rounded-t-panel bg-cream scrollbar-bean"
        >
          <router-outlet />
        </main>
      </div>

      @if (isRemote) {
        <app-remote-status />
      }
      <app-player-bar />
      <app-context-menu />
    </div>
  `,
})
export class AppLayout {
  protected readonly view = inject(ViewService);
  protected readonly isRemote = inject(IS_REMOTE);
}
