import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { Area } from '../models/roomplanner';
import { AdminService } from '../services/admin.service';
import { AnnouncerService } from '../services/announcer.service';
import { FetchService } from '../services/fetch.service';
import { AppTitleStrategy } from '../shared/page-title';

/** Largest picture accepted; it travels as a data URL. */
export const MAX_PLAN_BYTES = 5 * 1024 * 1024;

/**
 * Uploads an office's floor plan: a picture plus the one sentence a screen
 * reader reads in its place. The description is required, because without it
 * the plan is a blank for anyone who cannot see it.
 */
@Component({
  selector: 'app-admin-floor-plan',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './admin-floor-plan.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminFloorPlanComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly adminService = inject(AdminService);
  private readonly announcer = inject(AnnouncerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titles = inject(AppTitleStrategy);
  private readonly subs = new Subscription();

  areaId = 0;
  area: Area | null = null;
  image = '';
  description = '';
  fileError = '';
  descriptionError = '';
  busy = false;

  get heading(): string {
    return `Floor plan of ${this.area?.area_name ?? 'the office'}`;
  }

  ngOnInit(): void {
    this.subs.add(this.route.paramMap.subscribe(params => (this.areaId = Number(params.get('id')))));
    this.subs.add(this.fetchService.responseMrbs$.subscribe(areas => {
      this.area = areas.find(a => a.id === this.areaId) ?? null;
      this.titles.set(this.heading);
    }));
    void this.fetchService.getOverviewday(null);
    void this.fetchService.getFloorPlans().then(plans => {
      const plan = plans.find(p => p.area_id === this.areaId);
      if (plan && !this.image) {
        this.image = plan.image;
        this.description = plan.description;
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  choose(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.fileError = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      this.fileError = 'Choose a JPEG or PNG picture.';
      return;
    }
    if (file.size > MAX_PLAN_BYTES) {
      this.fileError = 'The picture is larger than 5 MB.';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => (this.image = String(reader.result));
    reader.onerror = () => (this.fileError = 'The picture could not be read.');
    reader.readAsDataURL(file);
  }

  async save(): Promise<void> {
    if (this.busy) return;
    this.fileError = this.image ? this.fileError : 'Choose a picture.';
    this.descriptionError = this.description.trim() ? '' : 'Describe the plan in one sentence.';
    if (this.fileError || this.descriptionError) {
      document.getElementById(this.fileError ? 'plan-file' : 'plan-description')?.focus();
      return;
    }
    this.busy = true;
    const ok = await this.adminService.saveFloorPlan(this.areaId, this.image, this.description.trim());
    this.busy = false;
    if (ok) {
      this.announcer.announce(`Floor plan of ${this.area?.area_name ?? 'the office'} saved.`);
      void this.router.navigate(['/admin-create']);
    }
  }
}
