import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, combineLatest } from 'rxjs';

import { AnnouncerService } from '../services/announcer.service';
import { FetchService } from '../services/fetch.service';
import { dateKey, fromKey, longDay } from '../shared/dates';
import { displayName } from '../shared/people';
import { RoomContext, findRoom } from './room-context';

/** Books a desk for a colleague. A native select of everyone the backend knows. */
@Component({
  selector: 'app-book-for-other',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './book-for-other.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class BookForOtherComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly announcer = inject(AnnouncerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly subs = new Subscription();

  roomId = 0;
  date = fromKey(null);
  ctx: RoomContext | null = null;
  people: string[] = [];
  person = '';
  error = '';
  busy = false;

  protected readonly displayName = displayName;
  protected readonly longDay = longDay;

  get key(): string {
    return dateKey(this.date);
  }

  /** Everyone not already in the room on this day. */
  get choices(): string[] {
    const taken = new Set(this.ctx?.room.participants.map(p => p.username) ?? []);
    return this.people.filter(p => !taken.has(p));
  }

  ngOnInit(): void {
    this.subs.add(this.fetchService.usernames$.subscribe(people => (this.people = people)));
    this.subs.add(this.fetchService.responseMrbs$.subscribe(areas => (this.ctx = findRoom(areas, this.roomId))));
    this.subs.add(combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, query]) => {
      this.roomId = Number(params.get('id'));
      this.date = fromKey(query.get('date'));
      void this.fetchService.getOverviewday(this.date);
    }));
    void this.fetchService.getUsers();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  async submit(): Promise<void> {
    if (!this.ctx || this.busy) return;
    if (!this.person) {
      this.error = 'Choose a person.';
      document.getElementById('person')?.focus();
      return;
    }
    this.error = '';
    this.busy = true;
    const { room } = this.ctx;
    const ok = await this.fetchService.setJoin(room.id, room.entry_id, this.date, false, this.person);
    this.busy = false;
    if (ok) {
      this.announcer.announce(`Booked ${room.room_name} for ${displayName(this.person)} on ${longDay(this.date)}.`);
      void this.router.navigate(['/room', room.id], { queryParams: { date: this.key } });
    }
  }
}
