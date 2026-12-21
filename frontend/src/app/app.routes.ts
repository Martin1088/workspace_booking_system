import { Routes } from '@angular/router';

import { AdminFloorPlanComponent } from './admin/admin-floor-plan.component';
import { AdminOfficeComponent } from './admin/admin-office.component';
import { AdminRoomComponent } from './admin/admin-room.component';
import { AdminComponent } from './admin/admin.component';
import { LayoutComponent } from './layout/layout.component';
import { LoginComponent } from './login/login.component';
import { OfficesComponent } from './offices/offices.component';
import { RegisterComponent } from './register/register.component';
import { BookForOtherComponent } from './room/book-for-other.component';
import { RoomComponent } from './room/room.component';
import { WeeklyBookingComponent } from './room/weekly-booking.component';
import { adminGuard } from './services/admin.guard';
import { GuardService } from './services/guard.service';
import { TodayComponent } from './today/today.component';
import { WeekComponent } from './week/week.component';

/**
 * Routes without a `title` name their page themselves once the data is there
 * (`AppTitleStrategy.set`): a day, a week, a room.
 */
export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    canActivate: [GuardService],
    children: [
      { path: '', redirectTo: 'today', pathMatch: 'full' },
      { path: 'today', component: TodayComponent },
      { path: 'weekday', component: WeekComponent },
      { path: 'office-layout', component: OfficesComponent, title: 'Offices' },
      { path: 'room/:id', component: RoomComponent },
      { path: 'room/:id/someone-else', component: BookForOtherComponent, title: 'Book for someone else' },
      { path: 'room/:id/weekly', component: WeeklyBookingComponent, title: 'Book every week' },
      {
        path: '',
        canActivate: [adminGuard],
        children: [
          { path: 'admin-create', component: AdminComponent, title: 'Admin' },
          { path: 'admin/office/new', component: AdminOfficeComponent, title: 'Add an office' },
          { path: 'admin/office/:id', component: AdminOfficeComponent },
          { path: 'admin/office/:areaId/new-room', component: AdminRoomComponent },
          { path: 'admin/office/:id/floor-plan', component: AdminFloorPlanComponent },
          { path: 'admin/room/:id', component: AdminRoomComponent },
        ],
      },
    ],
  },
  { path: 'login', component: LoginComponent, title: 'Sign in' },
  { path: 'register', component: RegisterComponent, title: 'Register' },
  { path: '**', redirectTo: 'login' },
];
