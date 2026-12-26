import {
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
} from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

/** Al volver atrás deja la lista donde estaba; en una pantalla nueva arranca de arriba. */
@Directive({ selector: '[appScrollMemory]' })
export class ScrollMemory {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly positions = new Map<string, number>();

  constructor() {
    const router = inject(Router);
    let goingBack = false;

    const subscription = router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        goingBack = event.navigationTrigger === 'popstate';
        this.positions.set(router.url, this.element.scrollTop);
      } else if (event instanceof NavigationEnd) {
        const top = goingBack ? (this.positions.get(event.urlAfterRedirects) ?? 0) : 0;
        afterNextRender(() => (this.element.scrollTop = top), { injector: this.injector });
      }
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  }
}
