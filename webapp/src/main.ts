import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

if (location.hostname === 'localhost') {
  // Spotify no acepta volver a localhost, y la sesión se guarda por dirección
  location.hostname = '127.0.0.1';
} else {
  bootstrapApplication(App, appConfig).catch((err) => console.error(err));
}
