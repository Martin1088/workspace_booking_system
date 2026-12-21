import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { Area, Room } from '../models/roomplanner';
import { AnnouncerService } from '../services/announcer.service';
import { FetchService } from '../services/fetch.service';
import { addDays, dateKey, fromKey, isSameDay, longDay } from '../shared/dates';
import { AppTitleStrategy } from '../shared/page-title';
import { currentUser, displayName } from '../shared/people';

/**
 * The booking page: every office, every room as a heading, one line of text
 * (free desks, who is in) and one Join or Leave button. The day comes from
 * `?date=YYYY-MM-DD`, so the week view can link to any day.
 */
@Component({
  selector: 'app-today',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './today.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class TodayComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly announcer = inject(AnnouncerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titles = inject(AppTitleStrategy);
  private readonly subs = new Subscription();

  areas: Area[] = [];
  loading = false;
  loaded = false;
  /** Room whose button was pressed last; its request is still running. */
  busyRoom: number | null = null;
  date = fromKey(null);
  readonly me = currentUser();

  protected readonly displayName = displayName;

  get key(): string {
    return dateKey(this.date);
  }

  get isToday(): boolean {
    return isSameDay(this.date, new Date());
  }

  get heading(): string {
    return this.isToday ? `Today, ${longDay(this.date)}` : longDay(this.date);
  }

  /** The room the signed-in user sits in on this day, if any. */
  get myRoom(): { area: Area; room: Room } | null {
    for (const area of this.areas) {
      for (const room of area.rooms) if (this.isMine(room)) return { area, room };
    }
    return null;
  }

  ngOnInit(): void {
    this.subs.add(this.fetchService.loading$.subscribe(loading => (this.loading = loading)));
    this.subs.add(this.fetchService.responseMrbs$.subscribe(areas => (this.areas = areas)));
    this.subs.add(this.route.queryParamMap.subscribe(params => {
      this.date = fromKey(params.get('date'));
      this.titles.set(this.heading);
      void this.load();
    }));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private async load(): Promise<void> {
    await this.fetchService.getOverviewday(this.date);
    this.loaded = true;
  }

  isMine(room: Room): boolean {
    return !!this.me && room.participants.some(p => p.username === this.me);
  }

  free(room: Room): number {
    return Math.max(0, room.capacity - room.participants.length);
  }

  /** Everyone but the signed-in user, as short names. */
  others(room: Room): string[] {
    return room.participants.filter(p => p.username !== this.me).map(p => displayName(p.username));
  }

  /** Previous/next day: the URL changes, focus stays on the button, the new day is announced. */
  shift(days: number): void {
    this.goTo(addDays(this.date, days));
  }

  pick(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value) this.goTo(fromKey(value));
  }

  private goTo(date: Date): void {
    void this.router.navigate([], { queryParams: { date: dateKey(date) } }).then(() =>
      this.announcer.announce(`Showing ${isSameDay(date, new Date()) ? 'today, ' : ''}${longDay(date)}.`));
  }

  async toggle(area: Area, room: Room): Promise<void> {
    if (this.busyRoom !== null) return;
    this.busyRoom = room.id;
    const where = `${room.room_name} in ${area.area_name}`;
    const day = longDay(this.date);
    try {
      const mine = room.participants.find(p => p.username === this.me);
      if (mine) {
        if (await this.fetchService.deleteJoin(mine.id, this.date, false)) {
          this.announcer.announce(`You left ${where} for ${day}.`);
        }
      } else if (await this.fetchService.setJoin(room.id, room.entry_id, this.date, false, null)) {
        this.announcer.announce(`You joined ${where} for ${day}.`);
      }
    } finally {
      this.busyRoom = null;
    }
  }
}
