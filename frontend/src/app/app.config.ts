import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { API_BASE_URL } from './api-base-url.token';

export const appConfig: ApplicationConfig = {
  providers: [
    // Zone-based change detection, explicit since Angular 21 (the app relies on it).
    provideZoneChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withXhr()),
    { provide: 'API_BASE_URL', useValue: '/api/' },
  ],
};
