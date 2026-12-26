import { Component } from '@angular/core';

/** Ondas setentosas del fondo. */
@Component({
  selector: 'app-background-art',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg class="h-full w-full" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMin slice">
      <path
        class="fill-terracotta"
        d="M717 0V96C717 272 461 240 384 336C320 416 320 560 320 800H1280V0Z"
      />
      <path class="fill-olive" d="M1024 800V192a166 166 0 0 1 332 0V800Z" />
    </svg>
  `,
})
export class BackgroundArt {}
