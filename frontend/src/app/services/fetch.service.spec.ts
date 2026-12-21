import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';

import { FetchService } from './fetch.service';
import { testProviders } from '../../testing/test-providers';

describe('FetchService', () => {
  let service: FetchService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: testProviders });
    service = TestBed.inject(FetchService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the day overview and publishes it', async () => {
    const date = new Date('2026-12-21T00:00:00Z');
    const done = service.getOverviewday(date);

    const req = http.expectOne('/api/read/overviewday');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ date: date.toISOString() });
    req.flush({ result: [{ id: 1, area_name: 'Mannheim', rooms: [] }] });
    await done;

    expect((await firstValueFrom(service.responseMrbs$))[0].area_name).toBe('Mannheim');
    expect(await firstValueFrom(service.loading$)).toBeFalse();
  });

  it('cancels a booking and reloads the day', async () => {
    const date = new Date('2026-12-21T00:00:00Z');
    const done = service.deleteJoin(42, date, false);

    const del = http.expectOne('/api/delete/joinroom/42');
    expect(del.request.method).toBe('DELETE');
    del.flush('ok');
    await Promise.resolve();
    await new Promise(r => setTimeout(r));
    http.expectOne('/api/read/overviewday').flush({ result: [] });
    await done;
  });
});
