import type { DestroyRef } from '@angular/core';

export interface MenuItem {
  icon: string;
  label: string;
  disabled?: boolean;
  run: () => void;
}

export interface Menu {
  label: string;
  /** Es una función para que las opciones cambien con el menú abierto. */
  items: () => MenuItem[];
  /** Algo que hace falta solo mientras el menú está abierto. */
  whileOpen?: (destroyRef: DestroyRef) => void;
}
