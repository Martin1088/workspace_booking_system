import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { TitleStrategy, provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { AppTitleStrategy } from './shared/page-title';
import { API_BASE_URL } from './api-base-url.token';

export const appConfig: ApplicationConfig = {
  providers: [
    // Zone-based change detection, explicit since Angular 21 (the app relies on it).
    provideZoneChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withXhr()),
    { provide: 'API_BASE_URL', useValue: '/api/' },
    { provide: TitleStrategy, useExisting: AppTitleStrategy },
  ],
};
