import { Injectable, signal } from '@angular/core';

/**
 * Status messages ("You joined Room 1.02 ...") for everyone: shown as a toast
 * and read out by screen readers, because the layout renders them inside a
 * `role="status"` live region that exists from the start.
 */
@Injectable({ providedIn: 'root' })
export class AnnouncerService {
  readonly message = signal('');
  private timer: ReturnType<typeof setTimeout> | undefined;

  announce(text: string): void {
    clearTimeout(this.timer);
    // Empty first, so the same sentence twice in a row is announced twice.
    this.message.set('');
    setTimeout(() => this.message.set(text), 50);
    this.timer = setTimeout(() => this.message.set(''), 7000);
  }

  clear(): void {
    clearTimeout(this.timer);
    this.message.set('');
  }
}
