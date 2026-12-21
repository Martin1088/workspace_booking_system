import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { Injectable, Inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import {
  ApiMrbsResponse, ApiWeekResponse, FloorPlan, MrbsResponse, Users, WeekResponse,
} from '../models/roomplanner';
import { currentUser } from '../shared/people';

/** A readable sentence for a failed request: the backend's `message` where it sends one. */
export function describeError(e: unknown, fallback = 'Something went wrong. Try again.'): string {
  const err = e as { error?: { message?: string } | string; message?: string } | null;
  if (err && typeof err.error === 'object' && err.error?.message) return err.error.message;
  if (err && typeof err.error === 'string' && err.error) return err.error;
  return fallback;
}

/**
 * Reading and booking. Holds the last day and week overview as observable state
 * for the pages; the mutating calls report success as their result, so a page
 * only announces "You joined ..." when the server agreed.
 */
@Injectable({
  providedIn: 'root'
})
export class FetchService {
  private readonly apiReadUrl: string;
  private readonly apiUpdateUrl: string;
  private readonly apiDeleteUrl: string;

  private loading = new BehaviorSubject<boolean>(false);
  loading$ = this.loading.asObservable();

  private responseMrbs = new BehaviorSubject<MrbsResponse>([]);
  responseMrbs$ = this.responseMrbs.asObservable();

  private usernames = new BehaviorSubject<string[]>([]);
  usernames$ = this.usernames.asObservable();

  private weekData = new BehaviorSubject<WeekResponse>([]);
  weekData$ = this.weekData.asObservable();

  private info = new BehaviorSubject<string | null>(null);
  info$ = this.info.asObservable();

  constructor(private http: HttpClient,
              @Inject('API_BASE_URL') private baseUrl: string) {
    this.apiReadUrl = this.baseUrl + 'read/';
    this.apiUpdateUrl = this.baseUrl + 'update/';
    this.apiDeleteUrl = this.baseUrl + 'delete/';
  }

  setLoading(state: boolean): void {
    this.loading.next(state);
  }

  /** An error the layout shows in its alert region; `null` clears it. */
  setInfo(newInfo: string | null): void {
    this.info.next(newInfo);
  }

  async getOverviewday(inputDate: Date | null): Promise<boolean> {
    this.setLoading(true);
    try {
      const date = inputDate ? inputDate.toISOString() : null;
      const res = await firstValueFrom(this.http.post<ApiMrbsResponse>(this.apiReadUrl + 'overviewday', { date }));
      this.responseMrbs.next(res.result);
      return true;
    } catch (e) {
      this.info.next(describeError(e, 'The bookings could not be loaded.'));
      return false;
    } finally {
      this.setLoading(false);
    }
  }

  async getOverviewweek(inputDate: Date | null): Promise<boolean> {
    this.setLoading(true);
    try {
      const date = inputDate ? inputDate.toISOString() : null;
      const res = await firstValueFrom(this.http.post<ApiWeekResponse>(this.apiReadUrl + 'overviewweek', { date }));
      this.weekData.next(res.result);
      return true;
    } catch (e) {
      this.info.next(describeError(e, 'The week could not be loaded.'));
      return false;
    } finally {
      this.setLoading(false);
    }
  }

  /** Removes one participant from a day, then reloads that day (or its week). */
  async deleteJoin(id: number, date: Date, week: boolean): Promise<boolean> {
    this.setLoading(true);
    try {
      await firstValueFrom(this.http.delete<string>(this.apiDeleteUrl + 'joinroom/' + id.toString()));
      if (week) {
        await this.getOverviewweek(date);
      } else {
        await this.getOverviewday(date);
      }
      return true;
    } catch (e) {
      this.info.next(describeError(e, 'The booking could not be removed.'));
      return false;
    } finally {
      this.setLoading(false);
    }
  }

  /**
   * Books one desk for one day: through the day's entry when the room already
   * has one, by room id otherwise (the backend then creates the entry).
   * `otherUser` books for someone else; `null` books for the signed-in user.
   */
  async setJoin(
    room_id: number | null,
    entry_id: number | null,
    date: Date | null,
    week: boolean,
    otherUser: string | null
  ): Promise<boolean> {
    this.setLoading(true);
    try {
      const queryDate = date ? date.toISOString() : null;
      const username = otherUser ?? currentUser();
      if (entry_id === undefined || entry_id === null) {
        await firstValueFrom(this.http.post<string>(this.apiUpdateUrl + 'joinroom_id', { room_id, date: queryDate, username }));
      } else {
        await firstValueFrom(this.http.post<string>(this.apiUpdateUrl + 'joinroom_via_entry_id', { entry_id, date: queryDate, username }));
      }
      if (week) {
        await this.getOverviewweek(date);
      } else {
        await this.getOverviewday(date);
      }
      return true;
    } catch (e) {
      this.info.next(describeError(e, 'The desk could not be booked.'));
      return false;
    } finally {
      this.setLoading(false);
    }
  }

  /** Books one room on several days at once (the weekly booking). */
  async setJoins(room_id: number, dates: Date[], username: string | null): Promise<boolean> {
    this.setLoading(true);
    try {
      await firstValueFrom(
        this.http.post<string>(this.apiUpdateUrl + 'joinrooms_dates', {
          room_id: Number(room_id),
          dates: dates.map(d => d.toISOString()),
          username: username ?? currentUser(),
        })
      );
      return true;
    } catch (e) {
      this.info.next(describeError(e, 'The days could not be booked.'));
      return false;
    } finally {
      this.setLoading(false);
    }
  }

  async getUsers(): Promise<void> {
    try {
      const res = await firstValueFrom(this.http.get<Users>(this.apiReadUrl + 'users'));
      this.usernames.next(res.result);
    } catch (e) {
      this.info.next(describeError(e, 'The list of people could not be loaded.'));
    }
  }

  /**
   * Uploaded floor plans. The backend has no such route yet (see CLAUDE.md,
   * "Known gaps"), so a failure is not an error here: the offices page then
   * shows the plans supplied at deploy time.
   */
  async getFloorPlans(): Promise<FloorPlan[]> {
    try {
      const res = await firstValueFrom(this.http.get<{ result: FloorPlan[] }>(this.apiReadUrl + 'floorplans'));
      return res.result ?? [];
    } catch {
      return [];
    }
  }
}
