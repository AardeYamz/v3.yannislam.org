import {
  ApplicationConfig,
  isDevMode,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import {
  provideRouter,
  withEnabledBlockingInitialNavigation,
  withInMemoryScrolling,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      // Wait for the first route, lazy chunk included, before creating the root
      // component. Otherwise hydration finds an empty router-outlet on the lazy
      // routes, drops their prerendered content, and the footer jumps up and back.
      withEnabledBlockingInitialNavigation(),
    ),
    provideClientHydration(),
    // Registered as soon as the application is stable or after 30 seconds
    // (whichever comes first), same as the previous ServiceWorkerModule.register() call.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
