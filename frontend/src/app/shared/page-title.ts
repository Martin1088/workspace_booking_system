import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { DEMO_MODE } from '../demo/demo-mode';

const APP = 'Workspace Booking';

/**
 * "Today, Monday 21 December – Workspace Booking": the route's `title`, refined
 * by the page once its data is there (`set`). The document title is the first
 * thing a screen reader announces after a navigation.
 */
@Injectable({ providedIn: 'root' })
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly demo = inject(DEMO_MODE);

  /**
   * Routes whose title depends on their data (a day, a room) carry no `title`
   * and call `set` themselves; for those the title is left alone here, because
   * this runs after the page has already set it.
   */
  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot);
    if (title !== undefined) this.set(title);
  }

  set(page: string | null): void {
    const base = this.demo ? `Demo – ${APP}` : APP;
    this.title.setTitle(page ? `${page} – ${base}` : base);
  }
}
