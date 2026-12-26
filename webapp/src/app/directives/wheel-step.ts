import { Directive, output } from '@angular/core';

const LINE_PX = 16;
/** Una muesca de rueda pasa de largo; un trackpad manda deltas chicos y se van sumando. */
const STEP_PX = 40;

/** Avisa +1 al girar la rueda hacia arriba y -1 hacia abajo, sin mover la página. */
@Directive({
  selector: '[appWheelStep]',
  host: { '(wheel)': 'onWheel($event)' },
})
export class WheelStep {
  readonly appWheelStep = output<1 | -1>();
  private pending = 0;

  protected onWheel(event: WheelEvent) {
    event.preventDefault();
    const delta =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * LINE_PX : event.deltaY;
    if (delta * this.pending < 0) this.pending = 0; // cambió de sentido
    this.pending += delta;
    if (Math.abs(this.pending) < STEP_PX) return;
    this.appWheelStep.emit(this.pending < 0 ? 1 : -1);
    this.pending = 0;
  }
}
