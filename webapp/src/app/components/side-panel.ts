import { Component, input } from '@angular/core';

/** Panel bordó. En el celular se achica a una fila de botones que se desliza. */
@Component({
  selector: 'app-side-panel',
  host: { class: 'block' },
  template: `
    <nav
      [attr.aria-label]="heading()"
      class="rounded-full bg-maroon p-1 text-cream md:h-full md:overflow-y-auto md:rounded-none md:rounded-t-panel md:px-5 md:py-8"
    >
      <h2 class="mb-5 hidden text-center font-title text-2xl md:block">{{ heading() }}</h2>
      <div class="no-scrollbar flex gap-1 overflow-x-auto rounded-full md:flex-col md:gap-2 md:rounded-none">
        <ng-content />
      </div>
    </nav>
  `,
})
export class SidePanel {
  readonly heading = input.required<string>();
}
