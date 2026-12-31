import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { RemoteControlService } from './services/remote-control.service';
import { IS_REMOTE } from './utils/is-remote';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(),
    // Solo la compu recibe órdenes: los demás aparatos las mandan
    provideAppInitializer(() => {
      if (!inject(IS_REMOTE)) inject(RemoteControlService).listen();
    }),
  ],
};
