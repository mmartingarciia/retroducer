import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-nav-link',
  imports: [RouterLink, RouterLinkActive],
  host: { class: 'block shrink-0' },
  template: `
    <a
      [routerLink]="path()"
      routerLinkActive="bg-terracotta"
      ariaCurrentWhenActive="page"
      class="block whitespace-nowrap rounded-full px-4 py-2.5 font-semibold hover:bg-terracotta/50 md:px-5 md:text-lg"
    >
      {{ label() }}
    </a>
  `,
})
export class NavLink {
  readonly path = input.required<string>();
  readonly label = input.required<string>();
}
