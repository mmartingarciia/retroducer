import { InjectionToken } from '@angular/core';

const THIS_COMPUTER = ['localhost', '127.0.0.1'];

/** Si se abrió desde otro aparato: no suena acá, controla lo que suena en la compu. */
export const IS_REMOTE = new InjectionToken<boolean>('IS_REMOTE', {
  providedIn: 'root',
  factory: () => !THIS_COMPUTER.includes(location.hostname),
});
