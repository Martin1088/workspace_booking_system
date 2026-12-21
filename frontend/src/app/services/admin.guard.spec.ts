import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';

import { adminGuard } from './admin.guard';
import { AdminService } from './admin.service';
import { testProviders } from '../../testing/test-providers';

describe('adminGuard', () => {
  const run = () => TestBed.runInInjectionContext(() =>
    adminGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  beforeEach(() => TestBed.configureTestingModule({ providers: testProviders }));

  it('sends a non-admin to /today', () => {
    expect((run() as UrlTree).toString()).toBe('/today');
  });

  it('lets an admin through', () => {
    TestBed.inject(AdminService).setAdmin(true);
    expect(run()).toBeTrue();
  });
});
