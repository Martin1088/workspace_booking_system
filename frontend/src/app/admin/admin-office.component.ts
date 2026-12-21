import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { Area } from '../models/roomplanner';
import { AdminService } from '../services/admin.service';
import { AnnouncerService } from '../services/announcer.service';
import { FetchService } from '../services/fetch.service';
import { AppTitleStrategy } from '../shared/page-title';

/** Adds an office (`admin/office/new`) or renames and deletes one (`admin/office/:id`). */
@Component({
  selector: 'app-admin-office',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './admin-office.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminOfficeComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly adminService = inject(AdminService);
  private readonly announcer = inject(AnnouncerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titles = inject(AppTitleStrategy);
  private readonly subs = new Subscription();

  areaId: number | null = null;
  area: Area | null = null;
  name = '';
  error = '';
  busy = false;
  confirming = false;

  get isNew(): boolean {
    return this.areaId === null;
  }

  get heading(): string {
    return this.isNew ? 'Add an office' : `Change ${this.area?.area_name ?? 'office'}`;
  }

  ngOnInit(): void {
    this.subs.add(this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      this.areaId = id ? Number(id) : null;
      this.confirming = false;
      this.error = '';
    }));
    this.subs.add(this.fetchService.responseMrbs$.subscribe(areas => {
      const area = areas.find(a => a.id === this.areaId) ?? null;
      if (area && !this.area) this.name = area.area_name;
      this.area = area;
      this.titles.set(this.heading);
    }));
    if (!this.isNew) void this.fetchService.getOverviewday(null);
    this.titles.set(this.heading);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  async save(): Promise<void> {
    if (this.busy) return;
    const name = this.name.trim();
    if (!name) {
      this.error = 'Enter a name.';
      document.getElementById('office-name')?.focus();
      return;
    }
    this.error = '';
    this.busy = true;
    const ok = this.isNew
      ? await this.adminService.createArea(name)
      : await this.adminService.updateArea(this.areaId!, name);
    this.busy = false;
    if (ok) {
      this.announcer.announce(this.isNew ? `${name} added.` : `Renamed to ${name}.`);
      void this.router.navigate(['/admin-create']);
    }
  }

  async remove(): Promise<void> {
    if (this.busy || this.areaId === null) return;
    this.busy = true;
    const name = this.area?.area_name ?? 'The office';
    const ok = await this.adminService.deleteArea(this.areaId);
    this.busy = false;
    if (ok) {
      this.announcer.announce(`${name} deleted.`);
      void this.router.navigate(['/admin-create']);
    }
  }

  askDelete(): void {
    this.confirming = true;
    setTimeout(() => document.getElementById('confirm-text')?.focus());
  }

  cancelDelete(): void {
    this.confirming = false;
    setTimeout(() => document.getElementById('delete-office')?.focus());
  }
}
