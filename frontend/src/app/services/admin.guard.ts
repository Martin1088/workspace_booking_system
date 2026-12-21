import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AdminService } from './admin.service';

/** Admin pages; everyone else lands on the booking page. Runs after `GuardService` has set the admin flag. */
export const adminGuard: CanActivateFn = () =>
  inject(AdminService).getAdminValue() || inject(Router).createUrlTree(['/today']);
