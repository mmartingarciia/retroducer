import { Component, input } from '@angular/core';

@Component({
  selector: 'app-icon',
  host: { class: 'material-symbols-outlined select-none leading-none', 'aria-hidden': 'true' },
  template: `{{ name() }}`,
  styles: `:host { font-variation-settings: 'FILL' 1, 'wght' 500; }`,
})
export class Icon {
  readonly name = input.required<string>();
}
