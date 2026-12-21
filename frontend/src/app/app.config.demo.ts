import { ApplicationConfig, EnvironmentInjector, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { HttpBackend, provideHttpClient, withXhr } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { provideRouter, withHashLocation } from '@angular/router';

import { routes } from './app.routes';
import { DemoBackend } from './demo/demo-backend';
import { createDemoControls } from './demo/demo-controls';
import { DEMO_CONTROLS, DEMO_MODE } from './demo/demo-mode';

/**
 * The `demo` build configuration swaps this in for `app.config.ts`
 * (`fileReplacements` in angular.json). It is the regular configuration plus:
 *
 * - `HttpBackend` bound to `DemoBackend`, so every `/api/*` call is answered
 *   in the browser from seed data and the services need no change;
 * - hash routing, because GitHub Pages has no rewrite rule that sends unknown
 *   paths back to index.html;
 * - the demo tokens the login page and the demo bar read.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    // Zone-based change detection, explicit since Angular 21 (the app relies on it).
    provideZoneChangeDetection(),
    provideRouter(routes, withHashLocation()),
    provideHttpClient(withXhr()),
    { provide: HttpBackend, useClass: DemoBackend },
    { provide: 'API_BASE_URL', useValue: '/api/' },
    { provide: DEMO_MODE, useValue: true },
    {
      provide: DEMO_CONTROLS,
      useFactory: (injector: EnvironmentInjector) => createDemoControls(injector),
      deps: [EnvironmentInjector],
    },
    provideAppInitializer(() => { inject(Title).setTitle('Demo — Workspace Booking System'); }),
  ],
};
