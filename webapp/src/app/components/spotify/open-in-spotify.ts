import { Component, input } from '@angular/core';

@Component({
  selector: 'app-open-in-spotify',
  template: `
    <a
      class="text-sm font-semibold underline underline-offset-2"
      target="_blank"
      rel="noopener"
      [href]="link()"
      >Abrir en Spotify</a
    >
  `,
})
export class OpenInSpotify {
  readonly link = input.required<string>();
}
