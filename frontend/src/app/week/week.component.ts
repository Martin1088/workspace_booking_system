import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { Area, Room, WeekData } from '../models/roomplanner';
import { AnnouncerService } from '../services/announcer.service';
import { FetchService } from '../services/fetch.service';
import { addDays, dateKey, fromKey, isSameDay, longDay, mondayOf, shortDay } from '../shared/dates';
import { AppTitleStrategy } from '../shared/page-title';
import { currentUser } from '../shared/people';

interface Day {
  date: Date;
  key: string;
  area: Area | null;
  mine: Room | null;
}

/**
 * The week for one office: one section per day, a line per room, and a link
 * to that day's booking page. No grid, so it reads top to bottom on a phone and
 * with a screen reader alike.
 */
@Component({
  selector: 'app-week',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './week.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class WeekComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly announcer = inject(AnnouncerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titles = inject(AppTitleStrategy);
  private readonly subs = new Subscription();

  monday = mondayOf(fromKey(null));
  week: WeekData[] = [];
  office: number | null = null;
  loading = false;
  loaded = false;
  readonly me = currentUser();

  protected readonly longDay = longDay;

  get heading(): string {
    return `Week of ${shortDay(this.monday)}`;
  }

  /** Offices as the first day lists them. */
  get offices(): Area[] {
    return this.week[0]?.areas ?? [];
  }

  get officeId(): number | null {
    return this.offices.some(a => a.id === this.office) ? this.office : (this.offices[0]?.id ?? null);
  }

  get days(): Day[] {
    return this.week.map((d, i) => {
      const date = addDays(this.monday, i);
      const area = d.areas.find(a => a.id === this.officeId) ?? null;
      const mine = d.areas.flatMap(a => a.rooms).find(r => r.participants.some(p => p.username === this.me)) ?? null;
      return { date, key: dateKey(date), area, mine };
    });
  }

  isToday(date: Date): boolean {
    return isSameDay(date, new Date());
  }

  free(room: Room): number {
    return Math.max(0, room.capacity - room.participants.length);
  }

  /** "Room 1.01, Mannheim" when the user's room on that day is in another office. */
  where(room: Room): string {
    const area = this.week.flatMap(d => d.areas).find(a => a.rooms.some(r => r.id === room.id));
    return area && area.id !== this.officeId ? `${room.room_name}, ${area.area_name}` : room.room_name;
  }

  ngOnInit(): void {
    this.subs.add(this.fetchService.loading$.subscribe(loading => (this.loading = loading)));
    this.subs.add(this.fetchService.weekData$.subscribe(week => (this.week = week)));
    this.subs.add(this.route.queryParamMap.subscribe(params => {
      this.monday = mondayOf(fromKey(params.get('date')));
      const office = Number(params.get('office'));
      this.office = office > 0 ? office : null;
      this.titles.set(this.heading);
      void this.fetchService.getOverviewweek(this.monday).then(() => (this.loaded = true));
    }));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  shift(weeks: number): void {
    const monday = addDays(this.monday, weeks * 7);
    void this.router.navigate([], { queryParams: { date: dateKey(monday) }, queryParamsHandling: 'merge' })
      .then(() => this.announcer.announce(`Showing the week of ${shortDay(monday)}.`));
  }

  chooseOffice(id: number): void {
    void this.router.navigate([], { queryParams: { office: id }, queryParamsHandling: 'merge' });
  }
}
