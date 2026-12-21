import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { AnnouncerService } from '../services/announcer.service';
import { FetchService } from '../services/fetch.service';
import { WORKING_DAYS, dateKey, fromKey, shortDay, weeklyDates } from '../shared/dates';
import { joinNames } from '../shared/people';
import { RoomContext, findRoom } from './room-context';

/** Books one room on the same weekdays for several weeks: native checkboxes, a select, and a sentence saying what will happen. */
@Component({
  selector: 'app-weekly-booking',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './weekly-booking.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class WeeklyBookingComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly announcer = inject(AnnouncerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly subs = new Subscription();

  readonly days = WORKING_DAYS;
  readonly weekOptions = Array.from({ length: 15 }, (_, i) => i + 1);
  roomId = 0;
  ctx: RoomContext | null = null;
  chosen: Record<number, boolean> = {};
  weeks = 4;
  error = '';
  busy = false;

  get weekdays(): number[] {
    return this.days.filter(d => this.chosen[d.num]).map(d => d.num);
  }

  get dates(): Date[] {
    return weeklyDates(this.weekdays, this.weeks);
  }

  /** "Every Monday and Wednesday from 28 December to 20 January: 8 days." */
  get summary(): string {
    const dates = this.dates;
    if (!dates.length) return 'No days chosen yet.';
    const names = this.days.filter(d => this.chosen[d.num]).map(d => d.name);
    const count = dates.length === 1 ? '1 day' : `${dates.length} days`;
    return `Every ${joinNames(names)} from ${shortDay(dates[0])} to ${shortDay(dates[dates.length - 1])}: ${count}.`;
  }

  ngOnInit(): void {
    this.subs.add(this.fetchService.responseMrbs$.subscribe(areas => (this.ctx = findRoom(areas, this.roomId))));
    this.subs.add(this.route.paramMap.subscribe(params => {
      this.roomId = Number(params.get('id'));
      void this.fetchService.getOverviewday(fromKey(null));
    }));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  async submit(): Promise<void> {
    if (this.busy) return;
    const dates = this.dates;
    if (!dates.length) {
      this.error = 'Choose at least one day.';
      document.getElementById('day-1')?.focus();
      return;
    }
    this.error = '';
    this.busy = true;
    const summary = this.summary;
    const ok = await this.fetchService.setJoins(this.roomId, dates, null);
    this.busy = false;
    if (ok) {
      const room = this.ctx?.room.room_name ?? 'the room';
      this.announcer.announce(`Booked ${room}. ${summary}`);
      void this.router.navigate(['/room', this.roomId], { queryParams: { date: dateKey(dates[0]) } });
    }
  }
}
