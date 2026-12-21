import { Component, OnDestroy, ChangeDetectionStrategy, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subscription, filter } from 'rxjs';

import { AdminService } from '../services/admin.service';
import { AnnouncerService } from '../services/announcer.service';
import { FetchService } from '../services/fetch.service';

interface Tab { label: string; route: string; icon: 'day' | 'week' | 'office' | 'admin' }

const TABS: Tab[] = [
  { label: 'Today', route: '/today', icon: 'day' },
  { label: 'Week', route: '/weekday', icon: 'week' },
  { label: 'Offices', route: '/office-layout', icon: 'office' },
];
const ADMIN_TAB: Tab = { label: 'Admin', route: '/admin-create', icon: 'admin' };

/**
 * The signed-in shell: skip link, the main navigation (a tab bar at the bottom
 * on phones, a bar at the top on wide screens), `<main>`, an alert region for
 * errors and a status region for confirmations.
 *
 * After every navigation to another page, focus moves to the new page's `<h1>`,
 * so a screen reader starts reading the new page instead of staying on the link
 * that was pressed. Changing only the query (another day) keeps focus where it is.
 */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './layout.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './layout.component.scss',
})
export class LayoutComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly adminService = inject(AdminService);
  protected readonly announcer = inject(AnnouncerService);
  private readonly subs = new Subscription();
  private lastPath: string | null = null;

  tabs: Tab[] = TABS;
  info = '';

  constructor() {
    const fetchService = inject(FetchService);
    this.subs.add(fetchService.info$.subscribe(info => (this.info = info ?? '')));
    this.subs.add(this.adminService.isAdmin$.subscribe(isAdmin => (this.tabs = isAdmin ? [...TABS, ADMIN_TAB] : TABS)));
    this.lastPath = this.path(this.router.url);
    this.subs.add(this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(e => {
      const path = this.path((e as NavigationEnd).urlAfterRedirects);
      if (path !== this.lastPath) {
        fetchService.setInfo(null);
        setTimeout(() => this.focusHeading());
      }
      this.lastPath = path;
    }));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private path(url: string): string {
    return url.split(/[?#]/)[0];
  }

  private focusHeading(): void {
    const target = document.querySelector<HTMLElement>('main h1') ?? document.getElementById('main-content');
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
  }

  /**
   * With hash routing a plain href="#main-content" would be read as a route, so
   * the skip link moves focus itself.
   */
  skipToMain(event: Event): void {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

}
