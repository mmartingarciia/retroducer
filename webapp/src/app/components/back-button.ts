import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from './icon';

@Component({
  selector: 'app-back-button',
  imports: [Icon],
  template: `
    <button
      type="button"
      class="grid size-11 place-items-center rounded-full bg-ink text-cream hover:bg-maroon"
      aria-label="Volver"
      title="Volver"
      (click)="goBack()"
    >
      <app-icon name="arrow_back" class="text-2xl" />
    </button>
  `,
})
export class BackButton {
  private readonly location = inject(Location);
  private readonly router = inject(Router);

  protected goBack() {
    const state = this.location.getState() as { navigationId?: number } | null;
    // Si se entró directo a esta pantalla no hay a dónde volver dentro de la app
    if ((state?.navigationId ?? 1) > 1) this.location.back();
    else this.router.navigate(['/albums']);
  }
}
