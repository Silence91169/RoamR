import { pointAlong, type Point, type RouteKey } from '@/demo/lib/geo';

export type Vehicle = 'moto' | 'car' | 'cycle' | 'foot';

export type Person = {
  id: string;
  name: string;
  /** Where the person is on a real road: route, start in km, and units moved per second. */
  route: RouteKey;
  startKm: number;
  speed: number;
  /** Trip shown on the person's tag. */
  trip: string;
  offline?: string;
  by: Vehicle;
  note: string;
};

export const ME: Person = {
  id: 'me', name: 'Raj', by: 'moto', route: 'Mumbai-Lonavala', startKm: 57, speed: 3, trip: 'Mumbai to Lonavala', note: '',
};

/** Friends who can be in groups. */
export const FRIENDS: Person[] = [
  { id: 'priya', name: 'Priya', by: 'moto', route: 'Mumbai-Lonavala', startKm: 61.5, speed: 2.9, trip: 'Mumbai to Lonavala', note: 'Leading the ride' },
  { id: 'leo', name: 'Leo', by: 'moto', route: 'Mumbai-Lonavala', startKm: 54, speed: 3, trip: 'Mumbai to Lonavala', note: 'On the Himalayan' },
  { id: 'aman', name: 'Aman', by: 'car', route: 'Mumbai-Lonavala', startKm: 49, speed: 1.6, trip: 'Mumbai to Lonavala', note: 'Carrying the tents' },
  { id: 'mia', name: 'Mia', by: 'car', route: 'Mumbai-Lonavala', startKm: 37, speed: 0, trip: 'Mumbai to Lonavala', offline: 'Last seen 18 min ago', note: 'Phone is off' },
];

/** Travelers the user has not met yet. */
export const TRAVELERS: Person[] = [
  { id: 'aanya', name: 'Aanya', by: 'moto', route: 'Mumbai-Pune', startKm: 58.4, speed: 3.2, trip: 'Mumbai to Pune', note: 'Weekend rider, coffee stops only' },
  { id: 'karan', name: 'Karan', by: 'car', route: 'Mumbai-Pune', startKm: 54.6, speed: 2.8, trip: 'Mumbai to Pune', note: 'Driving solo, seats free' },
  { id: 'mira', name: 'Mira', by: 'cycle', route: 'Khopoli-Lonavala', startKm: 1.2, speed: 0.8, trip: 'Khopoli to Lonavala', note: 'Cycling up the ghat' },
  { id: 'dev', name: 'Dev', by: 'foot', route: 'Lonavala-Karjat', startKm: 21, speed: 1.2, trip: 'Lonavala to Karjat', note: 'Trekking to Kondana caves' },
  { id: 'sana', name: 'Sana', by: 'car', route: 'Mumbai-Pune', startKm: 61.2, speed: 2.6, trip: 'Mumbai to Pune', note: 'Photographer, chasing fog' },
  { id: 'vikram', name: 'Vikram', by: 'moto', route: 'Lonavala-Karjat', startKm: 14.5, speed: 1.4, trip: 'Lonavala to Karjat', note: 'Riding a Classic 350' },
  { id: 'tara', name: 'Tara', by: 'cycle', route: 'Khopoli-Lonavala', startKm: 4.4, speed: 0.9, trip: 'Khopoli to Lonavala', note: 'First solo trip' },
  { id: 'neel', name: 'Neel', by: 'moto', route: 'Mumbai-Pune', startKm: 51.5, speed: 3.1, trip: 'Mumbai to Pune', note: 'Knows every vada pav stall' },
];

export const vehicles: Record<Vehicle, string> = { moto: 'Motorbike', car: 'Car', cycle: 'Bicycle', foot: 'On foot' };

/** Crew are purple and travelers are blue everywhere, on the map and in lists. */
export function roleOf(name: string) {
  if (name === ME.name) return 'me';
  if (FRIENDS.some((p) => p.name === name)) return 'crew';
  return TRAVELERS.some((p) => p.name === name) ? 'traveler' : 'other';
}

const everyone = new Map([ME, ...FRIENDS, ...TRAVELERS].map((p) => [p.id, p]));
export const person = (id: string) => everyone.get(id) ?? ME;

export function positionOf(p: Person, seconds: number): Point {
  return pointAlong(p.route, p.startKm * 100 + p.speed * seconds);
}
