import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription, combineLatest } from 'rxjs';

import { Participant } from '../models/roomplanner';
import { AnnouncerService } from '../services/announcer.service';
import { FetchService } from '../services/fetch.service';
import { dateKey, fromKey, longDay } from '../shared/dates';
import { AppTitleStrategy } from '../shared/page-title';
import { currentUser, displayName } from '../shared/people';
import { RoomContext, findRoom } from './room-context';

/** One room on one day: its description, everyone in it, Join, and the rarer options. A page, not a pop-up. */
@Component({
  selector: 'app-room',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './room.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class RoomComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly announcer = inject(AnnouncerService);
  private readonly route = inject(ActivatedRoute);
  private readonly titles = inject(AppTitleStrategy);
  private readonly subs = new Subscription();

  roomId = 0;
  date = fromKey(null);
  ctx: RoomContext | null = null;
  loaded = false;
  busy = false;
  readonly me = currentUser();

  protected readonly displayName = displayName;
  protected readonly longDay = longDay;

  get key(): string {
    return dateKey(this.date);
  }

  get mine(): Participant | undefined {
    return this.ctx?.room.participants.find(p => p.username === this.me);
  }

  get free(): number {
    return this.ctx ? Math.max(0, this.ctx.room.capacity - this.ctx.room.participants.length) : 0;
  }

  ngOnInit(): void {
    this.subs.add(this.fetchService.responseMrbs$.subscribe(areas => {
      this.ctx = findRoom(areas, this.roomId);
      if (this.ctx) this.titles.set(`${this.ctx.room.room_name}, ${this.ctx.area.area_name}`);
    }));
    this.subs.add(combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, query]) => {
      this.roomId = Number(params.get('id'));
      this.date = fromKey(query.get('date'));
      this.ctx = null;
      this.loaded = false;
      this.titles.set('Room');
      void this.fetchService.getOverviewday(this.date).then(() => (this.loaded = true));
    }));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  async join(): Promise<void> {
    if (!this.ctx || this.busy) return;
    this.busy = true;
    const { area, room } = this.ctx;
    if (await this.fetchService.setJoin(room.id, room.entry_id, this.date, false, null)) {
      this.announcer.announce(`You joined ${room.room_name} in ${area.area_name} for ${longDay(this.date)}.`);
    }
    this.busy = false;
  }

  async remove(person: Participant): Promise<void> {
    if (!this.ctx || this.busy) return;
    this.busy = true;
    const room = this.ctx.room.room_name;
    const who = person.username === this.me ? 'You left' : `${displayName(person.username)} was removed from`;
    if (await this.fetchService.deleteJoin(person.id, this.date, false)) {
      this.announcer.announce(`${who} ${room} for ${longDay(this.date)}.`);
    }
    this.busy = false;
  }
}
