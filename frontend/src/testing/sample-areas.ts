import { Area } from '../app/models/roomplanner';

/** The signed-in user the samples refer to; set it with `signIn()`. */
export const ME = 'alex.demo@example.org';

export function signIn(): void {
  localStorage.setItem('user', ME);
}

/** Two offices: Mannheim with the user in Room 1.01 and a full Room 1.02, Heidelberg with an empty room. */
export function sampleAreas(): Area[] {
  return [
    {
      id: 1, area_name: 'Mannheim', rooms: [
        { id: 1, room_name: 'Room 1.01', description: 'Quiet room', capacity: 2, entry_id: 10, registration_limit: 0,
          participants: [{ id: 100, username: ME }] },
        { id: 2, room_name: 'Room 1.02', description: '', capacity: 1, entry_id: 11, registration_limit: 0,
          participants: [{ id: 101, username: 'lea.schmidt@example.org' }] },
      ],
    },
    {
      id: 2, area_name: 'Heidelberg', rooms: [
        { id: 3, room_name: 'Room A', description: 'Window side', capacity: 3, entry_id: null, registration_limit: 0, participants: [] },
      ],
    },
  ];
}

/** Lets the promise chain after a flushed request run (the services await `firstValueFrom`). */
export const settle = () => new Promise<void>(resolve => setTimeout(resolve));
