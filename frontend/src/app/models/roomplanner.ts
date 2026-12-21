export interface Participant {
  id: number;
  username: string;
}

export interface Room {
  id: number;
  room_name: string;
  description: string;
  capacity: number;
  entry_id: number | null;
  registration_limit: number;
  participants: Participant[];
}

export interface Area {
  id: number;
  area_name: string;
  rooms: Room[];
}

export interface ApiMrbsResponse {
  result: Area[];
}

export interface Users {
  result: string[];
}

export type MrbsResponse = Area[];

export interface WeekData {
  date: string;
  weekday: string;
  areas: Area[];
}

export type WeekResponse = WeekData[];

export interface ApiWeekResponse {
  result: WeekData[];
}


export  interface LoginResponse {
  token: string,
  pid: string,
  name: string,
  is_verified: boolean,
  is_admin: boolean,
}

export interface ResponseMsg {
  message: string;
}

/** An uploaded floor plan: the image as a data URL and the sentence read out in its place. */
export interface FloorPlan {
  area_id: number;
  image: string;
  description: string;
}
