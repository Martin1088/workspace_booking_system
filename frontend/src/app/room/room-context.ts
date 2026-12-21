import { Area, Room } from '../models/roomplanner';

/** A room and its office, looked up in a day overview by the room id from the URL. */
export interface RoomContext { area: Area; room: Room }

export function findRoom(areas: Area[], roomId: number): RoomContext | null {
  for (const area of areas) {
    const room = area.rooms.find(r => r.id === roomId);
    if (room) return { area, room };
  }
  return null;
}
