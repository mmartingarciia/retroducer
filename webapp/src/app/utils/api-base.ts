import { isDevMode } from '@angular/core';

/**
 * El back es el mismo que sirve la web, así que alcanza con direcciones relativas: valen igual
 * en la compu y en el celular. Solo con `ng serve` está en otro puerto.
 */
export const API_BASE = isDevMode() ? `http://${location.hostname}:3000` : '';
