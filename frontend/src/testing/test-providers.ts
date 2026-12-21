import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

/**
 * What `app.config.ts` provides and every service needs: HttpClient (backed by
 * the testing controller, so no request leaves the test), a router and the
 * `'API_BASE_URL'` string token the services inject.
 *
 * Use it in every spec: `TestBed.configureTestingModule({ providers: testProviders })`.
 * Requests can then be asserted with `TestBed.inject(HttpTestingController)`.
 */
export const testProviders: (Provider | EnvironmentProviders)[] = [
  provideHttpClient(withXhr()),
  provideHttpClientTesting(),
  provideRouter([]),
  { provide: 'API_BASE_URL', useValue: '/api/' },
];
