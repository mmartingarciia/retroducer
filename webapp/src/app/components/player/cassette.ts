import { Component, computed, input } from '@angular/core';

const EMPTY_REEL = 15;
const FULL_REEL = 31;

/** Radio del rollo con esa parte de la cinta: lo que se reparte es el área, no el radio. */
function reelRadius(share: number): number {
  return Math.sqrt(EMPTY_REEL ** 2 + share * (FULL_REEL ** 2 - EMPTY_REEL ** 2));
}

/** El progreso del tema: la cinta pasa del rollo izquierdo al derecho. */
@Component({
  selector: 'app-cassette',
  host: {
    class: 'block',
    role: 'progressbar',
    'aria-label': 'Progreso del tema',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'percent()',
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
          <circle class="fill-ink" [attr.r]="reel.radius" />
          <circle class="fill-cream" r="13" />
          <g class="reel" [class.spinning]="playing()">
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
  `,
  styles: `
    .reel { animation: spin 4s linear infinite paused; }
    .spinning { animation-play-state: running; }
    @keyframes spin { to { transform: rotate(-360deg); } }
    @media (prefers-reduced-motion: reduce) { .reel { animation: none; } }
  `,
})
export class Cassette {
  /** De 0 a 1. */
  readonly progress = input.required<number>();
  readonly playing = input(false);

  protected readonly percent = computed(() => Math.round(this.progress() * 100));
  protected readonly reels = computed(() => [
    { x: 68, radius: reelRadius(1 - this.progress()) },
    { x: 172, radius: reelRadius(this.progress()) },
  ]);
}
