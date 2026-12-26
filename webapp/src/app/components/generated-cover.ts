import { Component, computed, input } from '@angular/core';
import { coverArtFor } from '../utils/cover-art';

/** Tapa dibujada para los álbumes que no traen una. */
@Component({
  selector: 'app-generated-cover',
  host: { class: 'block' },
  template: `
    @let c = art().colors;
    <svg viewBox="0 0 100 100" class="block h-full w-full" aria-hidden="true">
      <rect width="100" height="100" [attr.class]="c[0]" />
      @switch (art().pattern) {
        @case ('circles') {
          <circle cx="50" cy="60" r="42" [attr.class]="c[1]" />
          <circle cx="50" cy="60" r="29" [attr.class]="c[2]" />
          <circle cx="50" cy="60" r="16" [attr.class]="c[3]" />
        }
        @case ('arches') {
          <path d="M14 100V50a36 36 0 0 1 72 0v50z" [attr.class]="c[1]" />
          <path d="M26 100V50a24 24 0 0 1 48 0v50z" [attr.class]="c[2]" />
          <path d="M38 100V50a12 12 0 0 1 24 0v50z" [attr.class]="c[3]" />
        }
        @case ('waves') {
          <path d="M0 30C30 0 60 60 100 25V100H0z" [attr.class]="c[1]" />
          <path d="M0 52C30 22 60 82 100 47V100H0z" [attr.class]="c[2]" />
          <path d="M0 74C30 44 60 104 100 69V100H0z" [attr.class]="c[3]" />
        }
        @case ('mountains') {
          <path d="M0 100L50 22l50 78z" [attr.class]="c[1]" />
          <path d="M0 100L30 52l32 48z" [attr.class]="c[3]" />
          <circle cx="76" cy="24" r="12" [attr.class]="c[2]" />
        }
        @case ('halves') {
          <path d="M0 0a50 50 0 0 0 100 0z" [attr.class]="c[1]" />
          <path d="M0 100a50 50 0 0 1 100 0z" [attr.class]="c[2]" />
          <circle cx="50" cy="50" r="9" [attr.class]="c[3]" />
        }
        @case ('corner') {
          <circle cx="0" cy="100" r="84" [attr.class]="c[1]" />
          <circle cx="0" cy="100" r="60" [attr.class]="c[2]" />
          <circle cx="0" cy="100" r="36" [attr.class]="c[3]" />
        }
      }
    </svg>
  `,
})
export class GeneratedCover {
  readonly seed = input.required<string>();
  protected readonly art = computed(() => coverArtFor(this.seed()));
}
