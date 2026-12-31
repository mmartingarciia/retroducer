import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';

const HOLD_MS = 500;
const MAX_MOVE_PX = 10;

/** En el iPhone mantener apretado no dispara contextmenu, como sí pasa en Android: lo dispara esto. */
@Directive({
  host: { class: '[@media(hover:none)]:select-none [-webkit-touch-callout:none]' },
})
export class TouchHold {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private timer?: ReturnType<typeof setTimeout>;
  private start = { x: 0, y: 0 };
  private wasHeld = false;

  constructor() {
    // Solo Safari del iPhone y el iPad conocen esta propiedad
    if (!globalThis.CSS?.supports?.('-webkit-touch-callout', 'none')) return;
    this.element.addEventListener('touchstart', (event) => this.onStart(event), { passive: true });
    this.element.addEventListener('touchmove', (event) => this.onMove(event), { passive: true });
    this.element.addEventListener('touchend', (event) => this.onEnd(event));
    this.element.addEventListener('touchcancel', () => this.cancel());
    inject(DestroyRef).onDestroy(() => this.cancel());
  }

  private onStart({ touches, target }: TouchEvent) {
    this.cancel();
    this.wasHeld = false;
    if (touches.length > 1) return;
    this.start = { x: touches[0].clientX, y: touches[0].clientY };
    this.timer = setTimeout(() => {
      this.wasHeld = true;
      const { x: clientX, y: clientY } = this.start;
      const init = { clientX, clientY, bubbles: true, cancelable: true };
      target?.dispatchEvent(new MouseEvent('contextmenu', init));
    }, HOLD_MS);
  }

  private onMove({ touches }: TouchEvent) {
    const { clientX, clientY } = touches[0];
    const moved = Math.hypot(clientX - this.start.x, clientY - this.start.y);
    if (moved > MAX_MOVE_PX) this.cancel();
  }

  private onEnd(event: TouchEvent) {
    this.cancel();
    // Que al levantar el dedo no cuente además como un toque
    if (this.wasHeld) event.preventDefault();
  }

  private cancel() {
    clearTimeout(this.timer);
  }
}
