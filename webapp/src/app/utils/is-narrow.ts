import { InjectionToken, signal, type Signal } from '@angular/core';

/** Si la pantalla es angosta como la de un celular: lo mismo que no llegar al md: de Tailwind. */
export const IS_NARROW = new InjectionToken<Signal<boolean>>('IS_NARROW', {
  providedIn: 'root',
  factory: () => {
    // Las pruebas corren sin matchMedia
    const query = globalThis.matchMedia?.('(max-width: 767.98px)');
    const isNarrow = signal(query?.matches ?? false);
    query?.addEventListener('change', (event) => isNarrow.set(event.matches));
    return isNarrow.asReadonly();
  },
});
