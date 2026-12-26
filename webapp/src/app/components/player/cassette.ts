import { Component, computed, input, output } from '@angular/core';
import { WheelStep } from '../../directives/wheel-step';
import { formatTime } from '../../utils/format-time';

const EMPTY_REEL = 15;
const FULL_REEL = 31;
const DEGREES_PER_SECOND = 90;

/** Radio del rollo con esa parte de la cinta: lo que se reparte es el área, no el radio. */
function reelRadius(share: number): number {
  return Math.sqrt(EMPTY_REEL ** 2 + share * (FULL_REEL ** 2 - EMPTY_REEL ** 2));
}

/**
 * El progreso del tema: la cinta pasa del rollo izquierdo al derecho.
 * Encima hay un control deslizante invisible: tocar o arrastrar va a ese punto,
 * y la rueda o las flechas mueven de a poco.
 */
@Component({
  selector: 'app-cassette',
  imports: [WheelStep],
  host: {
    class:
      'relative block rounded-2xl has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-mustard',
    title: 'Tocá o arrastrá para moverte por el tema',
  },
  template: `
    <svg viewBox="0 0 240 149" class="block w-full">
      <rect class="fill-cream" width="240" height="149" rx="16" />
      <rect class="fill-mustard" x="14" y="12" width="212" height="12" />
      <rect class="fill-terracotta" x="14" y="24" width="212" height="12" />
      <rect class="fill-maroon" x="14" y="36" width="212" height="86" />
      <rect class="fill-mustard" x="26" y="44" width="188" height="68" rx="34" />
      @for (reel of reels(); track reel.x) {
        <g [attr.transform]="'translate(' + reel.x + ' 78)'">
          <circle class="tape fill-ink" [style.r.px]="reel.radius" />
          <circle class="fill-cream" r="13" />
          <g class="reel" [style.transform]="rotation()">
            @for (angle of [0, 60, 120]; track angle) {
              <rect
                class="fill-terracotta"
                x="-11"
                y="-2"
                width="22"
                height="4"
                [attr.transform]="'rotate(' + angle + ')'"
              />
            }
          </g>
          <circle class="fill-cream" r="5" />
        </g>
      }
      <path class="fill-mustard" d="M58 149l10-21h104l10 21z" />
      <circle class="fill-maroon" cx="84" cy="139" r="4" />
      <circle class="fill-maroon" cx="156" cy="139" r="4" />
    </svg>
    <input
      #slider
      type="range"
      min="0"
      step="1"
      aria-label="Progreso del tema"
      class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      [max]="duration()"
      [value]="progress()"
      [attr.aria-valuetext]="valueText()"
      (input)="seek.emit(slider.valueAsNumber)"
      (keydown.arrowleft)="step($event, -1)"
      (keydown.arrowright)="step($event, 1)"
      (appWheelStep)="seek.emit(progress() + $event * stepSeconds)"
    />
  `,
  styles: `
    /* Sin ancho de pulgar, el punto tocado es exacto */
    input {
      appearance: none;
    }
    input::-webkit-slider-thumb {
      appearance: none;
      width: 1px;
    }
    input::-moz-range-thumb {
      width: 1px;
      border: 0;
    }
    /* El audio avisa unas 4 veces por segundo: la transición une un aviso con el otro */
    .reel {
      transition: transform 300ms linear;
    }
    .tape {
      transition: r 300ms linear;
    }
    @media (prefers-reduced-motion: reduce) {
      .reel,
      .tape {
        transition: none;
      }
    }
  `,
})
export class Cassette {
  /** En segundos, igual que la duración. */
  readonly progress = input.required<number>();
  readonly duration = input.required<number>();
  readonly seek = output<number>();

  protected readonly stepSeconds = 5;
  protected readonly fraction = computed(() =>
    this.duration() ? Math.min(1, this.progress() / this.duration()) : 0,
  );
  protected readonly valueText = computed(
    () => `${formatTime(this.progress())} de ${formatTime(this.duration())}`,
  );
  /** Los rollos giran con el tema, así también acompañan al arrastrar. */
  protected readonly rotation = computed(
    () => `rotate(${-this.progress() * DEGREES_PER_SECOND}deg)`,
  );
  protected readonly reels = computed(() => [
    { x: 68, radius: reelRadius(1 - this.fraction()) },
    { x: 172, radius: reelRadius(this.fraction()) },
  ]);

  protected step(event: Event, direction: 1 | -1) {
    event.preventDefault();
    this.seek.emit(this.progress() + direction * this.stepSeconds);
  }
}
