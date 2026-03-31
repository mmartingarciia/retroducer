import { Component } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SidebarRailComponent } from './core/components/sidebar/sidebar-rail.component';
import { LibraryPanelComponent } from './core/components/sidebar/library-panel.component';
import { BottomPlayerComponent } from './core/components/bottom-player/bottom-player.component';
import { TopBarComponent } from './core/components/top-bar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, SidebarRailComponent, LibraryPanelComponent, BottomPlayerComponent, TopBarComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = 'webapp';

  constructor(private router: Router) {}

  /** Library panel only shows on the player (home) route */
  get isPlayerRoute(): boolean {
    return this.router.url === '/' || this.router.url === '';
  }
}
