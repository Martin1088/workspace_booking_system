import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { Subscription } from 'rxjs';

import { Area, FloorPlan } from '../models/roomplanner';
import { FetchService } from '../services/fetch.service';

/**
 * Each office's floor plan, an uploaded picture, with the sentence the admin
 * wrote as its alt text, followed by the rooms as a plain list, which is what a
 * screen reader user navigates by.
 */
@Component({
  selector: 'app-offices',
  standalone: true,
  templateUrl: './offices.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class OfficesComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly subs = new Subscription();

  areas: Area[] = [];
  plans = new Map<number, FloorPlan>();
  /** Offices whose picture failed to load. */
  missing = new Set<number>();
  loaded = false;

  ngOnInit(): void {
    this.subs.add(this.fetchService.responseMrbs$.subscribe(areas => (this.areas = areas)));
    void Promise.all([this.fetchService.getOverviewday(null), this.fetchService.getFloorPlans()]).then(([, plans]) => {
      this.plans = new Map(plans.map(p => [p.area_id, p]));
      this.missing.clear();
      this.loaded = true;
    });
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  /** The uploaded picture, else the one supplied at deploy time (relative, so a base href works). */
  image(area: Area): string {
    return this.plans.get(area.id)?.image ?? `assets/${area.area_name.toLowerCase()}.jpeg`;
  }

  alt(area: Area): string {
    return this.plans.get(area.id)?.description || `Floor plan of the ${area.area_name} office`;
  }
}
