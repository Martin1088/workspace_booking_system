import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { navAdmin, navUser } from '../models/roomplanner';
import { AuthService } from '../services/auth.service';
import { Router, RouterOutlet } from '@angular/router';
import { NavbarComponent } from '../navbar/navbar.component';
import { FetchService } from '../services/fetch.service';
import { AdminService } from '../services/admin.service';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, NavbarComponent],
  templateUrl: './layout.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './layout.component.scss',
})
export class LayoutComponent {
  private router = inject(Router);
  isAdmin = false;
  info: string = '';

  constructor(
    private fetchService: FetchService,
    private adminService: AdminService,
  ) {
    this.fetchService.info$.subscribe((info) => {
      this.info = info ?? '';
    });
    this.isAdmin = this.adminService.getAdminValue();
  }

  /**
   * With hash routing a plain href="#main-content" would be read as a route, so
   * the skip link moves focus itself.
   */
  skipToMain(event: Event) {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  // List of routes where navbar should be hidden
  private hiddenRoutes = ['/login', '/register'];

  // Use a function (or computed signal) to check current route
  hideNavbar(): boolean {
    return this.hiddenRoutes.includes(this.router.url);
  }

  protected readonly navAdmin = navAdmin;
  protected readonly navUser = navUser;
}
