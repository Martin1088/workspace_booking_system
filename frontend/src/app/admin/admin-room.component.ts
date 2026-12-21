import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { Area } from '../models/roomplanner';
import { AdminService } from '../services/admin.service';
import { AnnouncerService } from '../services/announcer.service';
import { FetchService } from '../services/fetch.service';
import { AppTitleStrategy } from '../shared/page-title';

/**
 * Adds a room (`admin/office/:areaId/new-room`) or changes one (`admin/room/:id`).
 * Deleting asks on the page itself, not through `window.confirm`.
 */
@Component({
  selector: 'app-admin-room',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './admin-room.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminRoomComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly adminService = inject(AdminService);
  private readonly announcer = inject(AnnouncerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titles = inject(AppTitleStrategy);
  private readonly subs = new Subscription();

  areas: Area[] = [];
  roomId: number | null = null;
  areaId: number | null = null;
  name = '';
  description = '';
  capacity = 4;
  error = '';
  busy = false;
  confirming = false;
  found = true;
  /** The name as saved; headings, the delete question and announcements use it, not the field being edited. */
  savedName = '';
  private filled = false;

  get isNew(): boolean {
    return this.roomId === null;
  }

  get heading(): string {
    if (this.isNew) return `Add a room to ${this.areaName(this.areaId) ?? 'the office'}`;
    return this.filled ? `Change ${this.savedName}` : 'Change room';
  }

  areaName(id: number | null): string | undefined {
    return this.areas.find(a => a.id === id)?.area_name;
  }

  ngOnInit(): void {
    this.subs.add(this.route.paramMap.subscribe(params => {
      const room = params.get('id');
      this.roomId = room ? Number(room) : null;
      this.areaId = params.get('areaId') ? Number(params.get('areaId')) : null;
      this.filled = false;
      this.confirming = false;
      this.error = '';
    }));
    this.subs.add(this.fetchService.responseMrbs$.subscribe(areas => {
      this.areas = areas;
      if (!this.isNew && !this.filled && areas.length) this.fill();
      this.titles.set(this.heading);
    }));
    void this.fetchService.getOverviewday(null);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private fill(): void {
    for (const area of this.areas) {
      const room = area.rooms.find(r => r.id === this.roomId);
      if (room) {
        this.name = room.room_name;
        this.savedName = room.room_name;
        this.description = room.description ?? '';
        this.capacity = room.capacity;
        this.areaId = area.id;
        this.filled = true;
        this.found = true;
        return;
      }
    }
    this.found = false;
  }

  async save(): Promise<void> {
    if (this.busy) return;
    const name = this.name.trim();
    if (!name) {
      this.error = 'Enter a name.';
      document.getElementById('room-name')?.focus();
      return;
    }
    this.error = '';
    this.busy = true;
    const capacity = Math.max(1, Number(this.capacity) || 1);
    const ok = this.isNew
      ? await this.adminService.createRoom(this.areaId!, name, this.description.trim(), capacity)
      : await this.adminService.updateRoom(this.roomId!, name, this.description.trim(), capacity, this.areaId!);
    this.busy = false;
    if (ok) {
      this.announcer.announce(this.isNew ? `${name} added.` : `${name} saved.`);
      void this.router.navigate(['/admin-create']);
    }
  }

  async remove(): Promise<void> {
    if (this.busy || this.roomId === null) return;
    this.busy = true;
    const ok = await this.adminService.deleteRoom(this.roomId);
    this.busy = false;
    if (ok) {
      this.announcer.announce(`${this.savedName} deleted.`);
      void this.router.navigate(['/admin-create']);
    }
  }

  askDelete(): void {
    this.confirming = true;
    setTimeout(() => document.getElementById('confirm-text')?.focus());
  }

  cancelDelete(): void {
    this.confirming = false;
    setTimeout(() => document.getElementById('delete-room')?.focus());
  }
}
