import {
  HttpBackend, HttpErrorResponse, HttpEvent, HttpRequest, HttpResponse, HttpXhrBackend,
} from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';

import { DEMO_PEOPLE, DemoDb, dayKey } from './demo-db';

/** Long enough that the loading spinners are actually shown once. */
const LATENCY_MS = 120;

type Body = Record<string, any>;
type Handler = (db: DemoDb, body: Body, params: string[], query: URLSearchParams) => unknown;

const OK = { message: 'Demo: done. Nothing is saved, a reload starts over.' };
const NOT_IN_DEMO = Symbol('not-in-demo');
const SIGNED_OUT = Symbol('signed-out');

/**
 * Every `/api/*` route the frontend calls, answered from `DemoDb`.
 * Paths are matched without the `/api/` prefix; `{n}` segments become params.
 */
const ROUTES: [method: string, pattern: string, handler: Handler][] = [
  // Login: the guard asks this on every navigation into the app.
  ['GET', 'oauth2/protected', db => {
    const role = db.role();
    if (!role) return SIGNED_OUT;
    const person = DEMO_PEOPLE[role];
    return { token: `demo-${role}`, pid: `demo-${role}`, name: person.username, is_verified: true, is_admin: role === 'admin' };
  }],
  ['GET', 'oauth2/authentik', () => NOT_IN_DEMO],
  ['POST', 'auth/login', () => NOT_IN_DEMO],
  ['POST', 'auth/register', () => NOT_IN_DEMO],

  // Reading
  ['POST', 'read/overviewday', (db, b) => ({ result: db.overviewDay(dayKey(b['date'])) })],
  ['POST', 'read/overviewweek', (db, b) => ({ result: db.overviewWeek(dayKey(b['date'])) })],
  ['GET', 'read/users', db => ({ result: db.users() })],

  // Booking
  ['POST', 'update/joinroom_id', (db, b) =>
    db.join(Number(b['room_id']), dayKey(b['date']), b['username'] ?? db.currentUser) ? OK : undefined],
  ['POST', 'update/joinroom_via_entry_id', (db, b) =>
    db.joinViaEntry(Number(b['entry_id']), b['username'] ?? db.currentUser) ? OK : undefined],
  ['POST', 'update/joinrooms_dates', (db, b) => {
    const dates: string[] = Array.isArray(b['dates']) ? b['dates'] : [];
    dates.forEach(date => db.join(Number(b['room_id']), dayKey(date), b['username'] ?? db.currentUser));
    return OK;
  }],
  ['DELETE', 'delete/joinroom/{n}', (db, _b, [id]) => db.leave(Number(id)) ? OK : undefined],

  // Administration
  ['GET', 'admin/rangedefaultentries', db => ({ RangeOfDefaultEntries: db.range() })],
  ['POST', 'admin/setdefaultentries', (db, b) => { db.setRange(b['start'], b['end']); return OK; }],
  ['DELETE', 'admin/deletedefaultentries', db => { db.clearRange(); return OK; }],
  ['POST', 'admin/createarea', (db, b) => { db.createArea(String(b['area_name'] ?? '')); return OK; }],
  ['POST', 'admin/updatearea/{n}', (db, b, [id]) => db.updateArea(Number(id), String(b['area_name'] ?? '')) ? OK : undefined],
  ['DELETE', 'admin/deletearea/{n}', (db, _b, [id]) => db.deleteArea(Number(id)) ? OK : undefined],
  ['POST', 'admin/createroom', (db, b) =>
    db.createRoom(Number(b['area_id']), b['room_name'], b['description'], b['capacity']) ? OK : undefined],
  ['POST', 'admin/updateroom', (db, b) =>
    db.updateRoom(Number(b['room_id']), b['area_id'], b['room_name'], b['description'], b['capacity']) ? OK : undefined],
  ['POST', 'admin/updateroom/{n}', (db, b, [id]) =>
    db.updateRoom(Number(id), b['area_id'], b['room_name'], b['description'], b['capacity']) ? OK : undefined],
  ['DELETE', 'admin/deleteroom/{n}', (db, _b, [id]) => db.deleteRoom(Number(id)) ? OK : undefined],
];

function match(method: string, path: string): { handler: Handler; params: string[] } | null {
  const segments = path.split('/').filter(Boolean);
  for (const [m, pattern, handler] of ROUTES) {
    if (m !== method) continue;
    const parts = pattern.split('/');
    if (parts.length !== segments.length) continue;
    const params: string[] = [];
    const ok = parts.every((part, i) => {
      if (part === '{n}') { params.push(segments[i]); return /^\d+$/.test(segments[i]); }
      return part === segments[i];
    });
    if (ok) return { handler, params };
  }
  return null;
}

/**
 * Replaces `HttpBackend`, the one token every `HttpClient` call ends up in, so
 * the services, the guard and the components need no change: for `/api/*` no
 * request ever leaves the browser. Everything else (static assets) goes to the
 * real XHR backend.
 *
 * Hand out data, apply trivial mutations, decide nothing: validation and
 * permission checks live in the real backend, and a copy here would drift.
 */
@Injectable()
export class DemoBackend implements HttpBackend {
  private readonly assets = inject(HttpXhrBackend);
  private readonly db = inject(DemoDb);

  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const url = request.urlWithParams;
    const apiAt = url.indexOf('/api/');
    if (apiAt < 0) return this.assets.handle(request);

    const [path, search] = url.slice(apiAt + '/api/'.length).split('?');
    const found = match(request.method, path);
    if (!found) {
      return this.fail(request, 404, `Demo: ${request.method} /api/${path} is not mapped. That is a bug in the demo.`);
    }

    const body = (request.body ?? {}) as Body;
    const result = found.handler(this.db, body, found.params, new URLSearchParams(search ?? ''));

    if (result === NOT_IN_DEMO) return this.fail(request, 501, 'This feature is not part of the demo.');
    if (result === SIGNED_OUT) return this.fail(request, 401, 'Demo: no role picked yet.');
    if (result === undefined) return this.fail(request, 404, 'Demo: not found.');

    return of(new HttpResponse({ status: 200, url: request.url, body: result })).pipe(delay(LATENCY_MS));
  }

  private fail(request: HttpRequest<unknown>, status: number, message: string): Observable<never> {
    return throwError(() => new HttpErrorResponse({
      status, url: request.url, error: { status, message }, statusText: message,
    })).pipe(delay(LATENCY_MS));
  }
}
