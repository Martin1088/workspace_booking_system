import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { Area } from '../models/roomplanner';
import { FetchService } from '../services/fetch.service';

/** Admin start page: offices with their rooms as links. Every change happens on its own page. */
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './admin.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminComponent implements OnInit, OnDestroy {
  private readonly fetchService = inject(FetchService);
  private readonly subs = new Subscription();

  areas: Area[] = [];
  loaded = false;

  ngOnInit(): void {
    this.subs.add(this.fetchService.responseMrbs$.subscribe(areas => (this.areas = areas)));
    void this.fetchService.getOverviewday(null).then(() => (this.loaded = true));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
