import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';

import { GuardService } from './guard.service';
import { AdminService } from './admin.service';
import { testProviders } from '../../testing/test-providers';

describe('GuardService', () => {
  let guard: GuardService;
  let http: HttpTestingController;

  const route = (adminOnly = false) => ({ data: { adminOnly } }) as unknown as ActivatedRouteSnapshot;
  const state = { url: '/today' } as RouterStateSnapshot;
  const run = (r: ActivatedRouteSnapshot) =>
    firstValueFrom(guard.canActivate(r, state) as Observable<boolean | UrlTree>);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: testProviders });
    guard = TestBed.inject(GuardService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('lets a signed-in user through and stores token, name and admin flag', async () => {
    const result = run(route());
    http.expectOne('/api/oauth2/protected').flush({ token: 't', name: 'alex', is_admin: false });

    expect(await result).toBeTrue();
    expect(localStorage.getItem('token')).toBe('t');
    expect(localStorage.getItem('user')).toBe('alex');
    expect(TestBed.inject(AdminService).getAdminValue()).toBeFalse();
  });

  it('sends a signed-out visitor to /login with the return URL', async () => {
    const result = run(route());
    http.expectOne('/api/oauth2/protected').flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect((await result as UrlTree).toString()).toBe('/login?returnUrl=%2Ftoday');
  });

  it('keeps a non-admin out of admin-only routes', async () => {
    const result = run(route(true));
    http.expectOne('/api/oauth2/protected').flush({ token: 't', name: 'alex', is_admin: false });

    expect((await result as UrlTree).toString()).toBe('/today');
  });

  it('lets an admin into admin-only routes', async () => {
    const result = run(route(true));
    http.expectOne('/api/oauth2/protected').flush({ token: 't', name: 'sam', is_admin: true });

    expect(await result).toBeTrue();
    expect(TestBed.inject(AdminService).getAdminValue()).toBeTrue();
  });
});
