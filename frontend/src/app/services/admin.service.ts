import { Inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom, Observable } from 'rxjs';

import { ResponseMsg } from '../models/roomplanner';
import { FetchService, describeError } from './fetch.service';

/**
 * Offices, rooms and floor plans. Every mutation resolves to whether it worked;
 * a failure is also put into `FetchService.info$`, which the layout shows as an
 * alert, so the pages only have to announce success.
 */
@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly apiUrl: string;
  private isAdmin = new BehaviorSubject<boolean>(false);
  isAdmin$ = this.isAdmin.asObservable();

  constructor(private fetchService: FetchService, private http: HttpClient,
              @Inject('API_BASE_URL') private baseUrl: string) {
    this.apiUrl = this.baseUrl + 'admin/';
  }

  setAdmin(isAdmin: boolean): void {
    this.isAdmin.next(isAdmin);
  }

  getAdminValue(): boolean {
    return this.isAdmin.value;
  }

  private async run<T>(request$: Observable<T>, failure: string): Promise<boolean> {
    try {
      await firstValueFrom(request$);
      this.fetchService.setInfo(null);
      return true;
    } catch (error) {
      this.fetchService.setInfo(describeError(error, failure));
      return false;
    }
  }

  createArea(area_name: string): Promise<boolean> {
    return this.run(this.http.post<ResponseMsg>(`${this.apiUrl}createarea`, { area_name }), 'The office could not be added.');
  }

  deleteArea(area_id: number): Promise<boolean> {
    return this.run(this.http.delete<ResponseMsg>(`${this.apiUrl}deletearea/${area_id}`), 'The office could not be deleted.');
  }

  updateArea(area_id: number, area_name: string): Promise<boolean> {
    return this.run(this.http.post<ResponseMsg>(`${this.apiUrl}updatearea/${area_id}`, { area_name }), 'The office could not be renamed.');
  }

  createRoom(area_id: number, room_name: string, description: string, capacity: number): Promise<boolean> {
    return this.run(
      this.http.post<ResponseMsg>(`${this.apiUrl}createroom`, { area_id, room_name, description, capacity }),
      'The room could not be added.',
    );
  }

  deleteRoom(roomId: number): Promise<boolean> {
    return this.run(this.http.delete<ResponseMsg>(`${this.apiUrl}deleteroom/${roomId}`), 'The room could not be deleted.');
  }

  updateRoom(room_id: number, room_name: string, description: string, capacity: number, area_id: number): Promise<boolean> {
    return this.run(
      this.http.post<ResponseMsg>(`${this.apiUrl}updateroom`, { room_id, area_id, room_name, description, capacity }),
      'The room could not be saved.',
    );
  }

  /** Not routed by the backend yet (CLAUDE.md, "Known gaps"); works in the demo. */
  saveFloorPlan(area_id: number, image: string, description: string): Promise<boolean> {
    return this.run(
      this.http.post<ResponseMsg>(`${this.apiUrl}floorplan/${area_id}`, { image, description }),
      'The floor plan could not be saved.',
    );
  }
}
