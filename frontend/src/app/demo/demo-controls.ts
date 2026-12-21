import { EnvironmentInjector } from '@angular/core';
import { Router } from '@angular/router';

import { AdminService } from '../services/admin.service';
import { DEMO_PEOPLE, DemoDb } from './demo-db';
import { DemoControls, DemoRole } from './demo-mode';

/** The only bridge from the shell (demo bar, login page) to `DemoDb`. Demo build only. */
export function createDemoControls(injector: EnvironmentInjector): DemoControls {
  const db = injector.get(DemoDb);
  const router = injector.get(Router);

  /**
   * Through the login page, so the layout (which reads the admin flag once,
   * when it is created) is built again for the new role.
   */
  const go = (target: string) =>
    router.navigateByUrl('/login', { skipLocationChange: true }).then(() => router.navigateByUrl(target));

  return {
    role: db.role.asReadonly(),
    people: { user: { name: DEMO_PEOPLE.user.name }, admin: { name: DEMO_PEOPLE.admin.name } },
    switchTo(role: DemoRole) {
      db.role.set(role);
      injector.get(AdminService).setAdmin(role === 'admin');
      go(role === 'admin' ? '/admin-create' : '/today');
    },
    reset() {
      db.reset();
      db.role.set(null);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('admin');
      router.navigateByUrl('/login');
    },
  };
}
