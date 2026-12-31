import { Component, ElementRef, inject, input } from '@angular/core';
import { Icon } from './icon';

/** Los tres puntos: abre lo mismo que el clic derecho. Solo aparece en pantallas táctiles. */
@Component({
  selector: 'app-menu-button',
  imports: [Icon],
  host: { class: 'hidden shrink-0 [@media(hover:none)]:block', '(click)': 'openMenu($event)' },
  template: `
    <button
      type="button"
      aria-haspopup="menu"
      class="grid size-11 place-items-center rounded-full text-ink active:bg-rule"
      [attr.aria-label]="'Opciones de ' + name()"
    >
      <app-icon name="more_vert" class="text-2xl" />
    </button>
  `,
})
export class MenuButton {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** De qué son las opciones, para el lector de pantalla. */
  readonly name = input.required<string>();

  protected openMenu(event: Event) {
    // Suele estar adentro de algo que también se toca
    event.stopPropagation();
    const { left: clientX, bottom: clientY } = this.element.getBoundingClientRect();
    const init = { clientX, clientY, bubbles: true, cancelable: true };
    this.element.dispatchEvent(new MouseEvent('contextmenu', init));
  }
}
