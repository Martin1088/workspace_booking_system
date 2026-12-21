import { TestBed } from '@angular/core/testing';
import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withXhr,
} from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { DemoBackend } from './demo-backend';
import { DEMO_PEOPLE, DemoDb, dayKey } from './demo-db';
import { Area } from '../models/roomplanner';

describe('DemoBackend', () => {
  let http: HttpClient;
  let db: DemoDb;
  const today = dayKey(new Date().toISOString());

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        { provide: HttpBackend, useClass: DemoBackend },
      ],
    });
    http = TestBed.inject(HttpClient);
    db = TestBed.inject(DemoDb);
  });

  const status = async (p: Promise<unknown>) => {
    try {
      await p;
      return 200;
    } catch (e) {
      return (e as HttpErrorResponse).status;
    }
  };

  it('answers 401 on the guard route until a role is picked', async () => {
    expect(
      await status(firstValueFrom(http.get('/api/oauth2/protected'))),
    ).toBe(401);

    db.role.set('admin');
    const me = await firstValueFrom(
      http.get<{ name: string; is_admin: boolean }>('/api/oauth2/protected'),
    );
    expect(me).toEqual(
      jasmine.objectContaining({
        name: DEMO_PEOPLE.admin.username,
        is_admin: true,
      }),
    );
  });

  it('books a room and cancels the booking again', async () => {
    db.role.set('user');
    const me = DEMO_PEOPLE.user.username;
    await firstValueFrom(
      http.post('/api/update/joinroom_id', {
        room_id: 2,
        date: new Date().toISOString(),
        username: me,
      }),
    );

    const day = await firstValueFrom(
      http.post<{ result: Area[] }>('/api/read/overviewday', {
        date: new Date().toISOString(),
      }),
    );
    const booking = day.result
      .flatMap((a) => a.rooms)
      .find((r) => r.id === 2)!
      .participants.find((p) => p.username === me)!;
    expect(booking).toBeDefined();

    await firstValueFrom(http.delete(`/api/delete/joinroom/${booking.id}`));
    const after = db
      .overviewDay(today)
      .flatMap((a) => a.rooms)
      .find((r) => r.id === 2)!;
    expect(after.participants.some((p) => p.username === me)).toBeFalse();
  });

  it('returns Monday to Friday for the week view', async () => {
    const week = await firstValueFrom(
      http.post<{ result: { weekday: string }[] }>('/api/read/overviewweek', {
        date: null,
      }),
    );
    expect(week.result.map((d) => d.weekday)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
    ]);
  });

  it('answers 404 for a route the demo does not know, and 501 for the real login', async () => {
    expect(await status(firstValueFrom(http.get('/api/does/not/exist')))).toBe(
      404,
    );
    expect(await status(firstValueFrom(http.post('/api/auth/login', {})))).toBe(
      501,
    );
  });

  it('stores an uploaded floor plan until the next reset', async () => {
    const plans = () => firstValueFrom(http.get<{ result: { area_id: number; description: string }[] }>('/api/read/floorplans'));
    expect((await plans()).result.map(p => p.area_id)).toEqual([1, 2]);

    await firstValueFrom(http.post('/api/admin/floorplan/2', { image: 'data:image/png;base64,AA==', description: 'Two rooms.' }));
    expect((await plans()).result.find(p => p.area_id === 2)?.description).toBe('Two rooms.');

    db.reset();
    expect((await plans()).result.find(p => p.area_id === 2)?.description).not.toBe('Two rooms.');
  });

  it('reset brings back the seed data', () => {
    db.createArea('Berlin');
    db.reset();
    expect(db.overviewDay(today).map((a) => a.area_name)).toEqual([
      'Mannheim',
      'Heidelberg',
    ]);
  });
});
