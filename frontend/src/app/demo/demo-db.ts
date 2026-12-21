import { Injectable, signal } from '@angular/core';

import { Area, Participant } from '../models/roomplanner';
import { DemoRole } from './demo-mode';

/** The people behind the two roles. Usernames look like the OAuth e-mail the real backend stores. */
export const DEMO_PEOPLE: Record<DemoRole, { name: string; username: string }> = {
  user: { name: 'Alex Demo', username: 'alex.demo@example.org' },
  admin: { name: 'Sam Admin', username: 'sam.admin@example.org' },
};

const COLLEAGUES = [
  'maria.keller@example.org',
  'jonas.weber@example.org',
  'lea.schmidt@example.org',
  'tim.becker@example.org',
  'nina.wolf@example.org',
  'paul.richter@example.org',
];

interface SeedRoom { id: number; room_name: string; description: string; capacity: number }
interface SeedArea { id: number; area_name: string; rooms: SeedRoom[] }

const SEED_AREAS: SeedArea[] = [
  {
    id: 1, area_name: 'Mannheim', rooms: [
      { id: 1, room_name: 'Room 1.01', description: 'Quiet room, 2 desks with docking stations', capacity: 2 },
      { id: 2, room_name: 'Room 1.02', description: 'Open space, 6 desks', capacity: 6 },
      { id: 3, room_name: 'Room 1.03', description: 'Team room with whiteboard, 4 desks', capacity: 4 },
    ],
  },
  {
    id: 2, area_name: 'Heidelberg', rooms: [
      { id: 4, room_name: 'Room A', description: 'Window side, 3 desks', capacity: 3 },
      { id: 5, room_name: 'Room B', description: 'Height-adjustable desks, 4 desks', capacity: 4 },
    ],
  },
];

/** One bookable day of one room, as `mrbs_entry` plus its participants. */
interface Entry { id: number; participants: Participant[] }

/** Local calendar day of an ISO timestamp, as the browser that sent it meant it. */
export function dayKey(iso: string | null | undefined): string {
  const d = iso ? new Date(iso) : new Date();
  const local = isNaN(d.getTime()) ? new Date() : d;
  const y = local.getFullYear();
  const m = String(local.getMonth() + 1).padStart(2, '0');
  const day = String(local.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * The whole "database" of the demo, in memory. A page reload starts from the
 * seed again. It hands out data and applies trivial mutations; it decides
 * nothing that the real backend decides (no permission checks).
 */
@Injectable({ providedIn: 'root' })
export class DemoDb {
  readonly role = signal<DemoRole | null>(null);

  private areas: SeedArea[] = [];
  /** Key `${roomId}|${YYYY-MM-DD}`. */
  private entries = new Map<string, Entry>();
  private nextId = 1;
  private rangeStart = '';
  private rangeEnd = '';

  constructor() {
    this.reset();
  }

  reset(): void {
    this.areas = structuredClone(SEED_AREAS);
    this.entries.clear();
    this.nextId = 1;
    this.seedBookings();
  }

  get currentUser(): string | null {
    const role = this.role();
    return role ? DEMO_PEOPLE[role].username : null;
  }

  users(): string[] {
    return [DEMO_PEOPLE.user.username, DEMO_PEOPLE.admin.username, ...COLLEAGUES].sort();
  }

  /** The day view: every area, every room, with that day's entry and participants. */
  overviewDay(day: string): Area[] {
    return this.areas.map(area => ({
      id: area.id,
      area_name: area.area_name,
      rooms: area.rooms.map(room => {
        const entry = this.entries.get(`${room.id}|${day}`);
        return {
          ...room,
          entry_id: entry?.id ?? null,
          registration_limit: room.capacity,
          participants: entry ? entry.participants.map(p => ({ ...p })) : [],
        };
      }),
    }));
  }

  /** Monday to Friday of the week that contains `day`, like the backend's `get_monday`. */
  overviewWeek(day: string): { date: string; weekday: string; areas: Area[] }[] {
    const [y, m, d] = day.split('-').map(Number);
    const monday = new Date(y, m - 1, d);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    return names.map((weekday, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      return { date: date.toISOString(), weekday, areas: this.overviewDay(dayKey(date.toISOString())) };
    });
  }

  join(roomId: number, day: string, username: string): boolean {
    if (!this.findRoom(roomId)) return false;
    const entry = this.entry(roomId, day);
    if (!entry.participants.some(p => p.username === username)) {
      entry.participants.push({ id: this.nextId++, username });
    }
    return true;
  }

  joinViaEntry(entryId: number, username: string): boolean {
    for (const entry of this.entries.values()) {
      if (entry.id === entryId) {
        if (!entry.participants.some(p => p.username === username)) {
          entry.participants.push({ id: this.nextId++, username });
        }
        return true;
      }
    }
    return false;
  }

  leave(participantId: number): boolean {
    for (const entry of this.entries.values()) {
      const index = entry.participants.findIndex(p => p.id === participantId);
      if (index >= 0) {
        entry.participants.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  createArea(name: string): void {
    const id = Math.max(0, ...this.areas.map(a => a.id)) + 1;
    this.areas.push({ id, area_name: name, rooms: [] });
  }

  updateArea(id: number, name: string): boolean {
    const area = this.areas.find(a => a.id === id);
    if (area) area.area_name = name;
    return !!area;
  }

  deleteArea(id: number): boolean {
    const before = this.areas.length;
    this.areas = this.areas.filter(a => a.id !== id);
    return this.areas.length < before;
  }

  createRoom(areaId: number, room_name: string, description: string, capacity: number): boolean {
    const area = this.areas.find(a => a.id === areaId);
    if (!area) return false;
    const id = Math.max(0, ...this.areas.flatMap(a => a.rooms.map(r => r.id))) + 1;
    area.rooms.push({ id, room_name, description, capacity: Number(capacity) || 1 });
    return true;
  }

  updateRoom(roomId: number, areaId: number, room_name: string, description: string, capacity: number): boolean {
    const room = this.findRoom(roomId);
    if (!room) return false;
    Object.assign(room, { room_name, description, capacity: Number(capacity) || room.capacity });
    const target = this.areas.find(a => a.id === Number(areaId));
    const source = this.areas.find(a => a.rooms.includes(room));
    if (target && source && target !== source) {
      source.rooms = source.rooms.filter(r => r !== room);
      target.rooms.push(room);
    }
    return true;
  }

  deleteRoom(roomId: number): boolean {
    for (const area of this.areas) {
      const before = area.rooms.length;
      area.rooms = area.rooms.filter(r => r.id !== roomId);
      if (area.rooms.length < before) return true;
    }
    return false;
  }

  range(): { start: string; end: string } {
    return { start: this.rangeStart, end: this.rangeEnd };
  }

  setRange(start: string, end: string): void {
    this.rangeStart = start;
    this.rangeEnd = end;
  }

  clearRange(): void {
    this.setRange('', '');
  }

  private findRoom(roomId: number): SeedRoom | undefined {
    return this.areas.flatMap(a => a.rooms).find(r => r.id === Number(roomId));
  }

  private entry(roomId: number, day: string): Entry {
    const key = `${roomId}|${day}`;
    let entry = this.entries.get(key);
    if (!entry) {
      entry = { id: this.nextId++, participants: [] };
      this.entries.set(key, entry);
    }
    return entry;
  }

  /** A believable office: colleagues spread over this week and the next one. */
  private seedBookings(): void {
    const today = new Date();
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const rooms = SEED_AREAS.flatMap(a => a.rooms);
    for (let offset = 0; offset < 12; offset++) {
      if (offset % 7 > 4) continue; // weekends
      const date = new Date(monday);
      date.setDate(monday.getDate() + offset);
      const day = dayKey(date.toISOString());
      COLLEAGUES.forEach((person, i) => {
        if ((i + offset) % 3 === 0) return; // nobody is in every day
        const room = rooms[(i * 2 + offset) % rooms.length];
        this.join(room.id, day, person);
      });
    }
    this.join(1, dayKey(today.toISOString()), DEMO_PEOPLE.admin.username);
    const start = new Date(monday);
    const end = new Date(monday);
    end.setMonth(end.getMonth() + 6);
    this.setRange(start.toISOString(), end.toISOString());
  }
}
