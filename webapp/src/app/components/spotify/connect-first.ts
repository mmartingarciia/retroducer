import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-connect-first',
  imports: [RouterLink],
  template: `
    <p>
      Primero
      <a routerLink="/spotify/account" class="font-semibold underline">conectá tu cuenta</a>.
    </p>
  `,
})
export class ConnectFirst {}
