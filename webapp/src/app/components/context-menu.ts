import { Component, inject } from '@angular/core';
import { ContextMenuService } from '../services/context-menu.service';
import { MenuPanel } from './menu-panel';

/** Muestra el menú de clic derecho abierto. Cualquier clic afuera lo cierra. */
@Component({
  selector: 'app-context-menu',
  imports: [MenuPanel],
  template: `
    @if (service.current(); as open) {
      <div class="fixed inset-0 z-50" (click)="service.close()" (contextmenu)="dismiss($event)">
        <app-menu-panel [menu]="open.menu" [x]="open.x" [y]="open.y" (closed)="service.close()" />
      </div>
    }
  `,
})
export class ContextMenu {
  protected readonly service = inject(ContextMenuService);

  protected dismiss(event: Event) {
    event.preventDefault();
    this.service.close();
  }
}
