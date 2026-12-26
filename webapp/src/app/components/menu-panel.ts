import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import type { Menu, MenuItem } from '../types/menu';
import { Icon } from './icon';

const MARGIN_PX = 8;

/** Lista de opciones donde se hizo clic, corrida lo necesario para que entre en la pantalla. */
@Component({
  selector: 'app-menu-panel',
  imports: [Icon],
  host: {
    role: 'menu',
    class: 'fixed block w-64 rounded-2xl bg-cream py-2 text-ink ring-4 ring-forest',
    '[attr.aria-label]': 'menu().label',
    '[style.left.px]': 'x()',
    '[style.top.px]': 'y()',
    '(keydown)': 'onKey($event)',
  },
  template: `
    @for (item of items(); track $index) {
      <button
        type="button"
        role="menuitem"
        class="flex min-h-11 w-full items-center gap-3 px-4 text-left font-semibold enabled:hover:bg-rule enabled:focus-visible:bg-rule enabled:focus-visible:outline-none disabled:text-muted"
        [disabled]="item.disabled"
        (click)="run(item)"
      >
        <app-icon [name]="item.icon" class="text-xl" />
        {{ item.label }}
      </button>
    }
  `,
})
export class MenuPanel implements OnInit {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);

  readonly menu = input.required<Menu>();
  readonly x = input.required<number>();
  readonly y = input.required<number>();
  readonly closed = output<void>();

  protected readonly items = computed(() => this.menu().items());

  constructor() {
    const previousFocus = document.activeElement as HTMLElement | null;
    this.destroyRef.onDestroy(() => previousFocus?.focus({ preventScroll: true }));

    afterNextRender(() => {
      this.keepInside();
      this.buttons()[0]?.focus({ preventScroll: true });
    });
  }

  ngOnInit() {
    this.menu().whileOpen?.(this.destroyRef);
  }

  protected run(item: MenuItem) {
    this.closed.emit();
    item.run();
  }

  protected onKey(event: KeyboardEvent) {
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      this.closed.emit();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const buttons = this.buttons();
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[(index + step + buttons.length) % buttons.length]?.focus();
  }

  private buttons() {
    return [...this.element.querySelectorAll<HTMLButtonElement>('button:enabled')];
  }

  private keepInside() {
    const { width, height } = this.element.getBoundingClientRect();
    const left = Math.min(this.x(), window.innerWidth - width - MARGIN_PX);
    const top = Math.min(this.y(), window.innerHeight - height - MARGIN_PX);
    this.element.style.left = `${Math.max(left, MARGIN_PX)}px`;
    this.element.style.top = `${Math.max(top, MARGIN_PX)}px`;
  }
}
