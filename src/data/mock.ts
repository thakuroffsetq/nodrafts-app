/**
 * Mock data used until the real API is wired up. Nothing here is real guest or staff data.
 */
import type { ChatMessage, ChatThread, Hotel, Person, Room, Shift, User } from './types';

export const MOCK_USER: User = {
  id: 'u1',
  name: 'Maria Lopez',
  email: 'maria@hotel.com',
  role: 'housekeeper',
  hotelIds: ['h1', 'h2', 'h3'],
};

/** Demo login accepted by the mock API. */
export const DEMO_EMAIL = 'maria@hotel.com';
export const DEMO_PASSWORD = 'clean123';

export const HOTELS: Hotel[] = [
  {
    id: 'h1',
    code: 'COTBA',
    name: 'Hampton Inn Cotulla',
    brand: 'Hampton',
    city: 'Cotulla, TX',
    brandColor: '#1F4E9C',
    monogram: 'H',
    latitude: 28.4369,
    longitude: -99.2348,
  },
  {
    id: 'h2',
    code: 'PRSSP',
    name: 'Spark Pearsall',
    brand: 'Spark',
    city: 'Pearsall, TX',
    brandColor: '#E8582A',
    monogram: 'S',
    latitude: 28.8922,
    longitude: -99.095,
  },
  {
    id: 'h3',
    code: 'DLYTR',
    name: 'Tru Dilley',
    brand: 'Tru',
    city: 'Dilley, TX',
    brandColor: '#1A9B8C',
    monogram: 'T',
    latitude: 28.6672,
    longitude: -99.1706,
  },
];

const r = (hotelId: string, number: string, status: Room['status'], cleanType: Room['cleanType'], bed: Room['bed'], extra: Partial<Room> = {}): Room => ({
  id: `${hotelId}-${number}`,
  hotelId,
  number,
  floor: Number(number[0]),
  status,
  cleanType,
  bed,
  rush: false,
  ...extra,
});

export const ROOMS: Room[] = [
  r('h1', '101', 'dirty', 'checkout', 'king', { rush: true, note: 'Early check-in at 11 AM' }),
  r('h1', '102', 'dirty', 'stayover', 'two_queens'),
  r('h1', '104', 'in_progress', 'checkout', 'king', { startedAt: Date.now() - 12 * 60_000, checks: [true, true, true, false, true] }),
  r('h1', '105', 'dnd', 'stayover', 'queen'),
  r('h1', '107', 'clean', 'checkout', 'two_queens', { finishedAt: Date.now() - 50 * 60_000 }),
  r('h1', '110', 'dirty', 'checkout', 'suite', { note: 'Extra towels requested' }),
  r('h1', '201', 'dirty', 'stayover', 'king'),
  r('h1', '203', 'inspected', 'checkout', 'king'),
  r('h1', '204', 'dirty', 'checkout', 'two_queens', { rush: true }),
  r('h1', '208', 'dirty', 'stayover', 'two_queens'),
  r('h1', '212', 'clean', 'stayover', 'queen'),
  r('h1', '215', 'dirty', 'checkout', 'king'),

  r('h2', '110', 'dirty', 'checkout', 'king', { rush: true }),
  r('h2', '112', 'dirty', 'stayover', 'queen'),
  r('h2', '118', 'clean', 'checkout', 'two_queens'),
  r('h2', '204', 'dirty', 'checkout', 'king'),

  r('h3', '301', 'dirty', 'checkout', 'king'),
  r('h3', '305', 'dnd', 'stayover', 'queen'),
  r('h3', '306', 'dirty', 'stayover', 'two_queens'),
];

/**
 * Shifts around today so the demo always has data. Most days have one shift;
 * some are split across hotels to show how 2, 3 and 4 shifts in a day look.
 */
export function buildShifts(today = new Date()): Shift[] {
  const out: Shift[] = [];
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const add = (d: Date, hotelId: string, start: string, end: string) => {
    const iso = toISODate(d);
    out.push({ id: `s-${iso}-${start}`, hotelId, date: iso, start, end });
  };
  for (let i = -45; i <= 60; i++) {
    // ~6 weeks back and 2 months ahead, so the month calendar has something to show
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const dow = d.getDay();
    if (i === 0) {
      // today: split between two nearby hotels
      add(d, 'h1', '08:00', '12:00');
      add(d, 'h2', '13:00', '17:00');
    } else if (i === 2) {
      add(d, 'h1', '07:00', '10:00');
      add(d, 'h3', '10:30', '13:30');
      add(d, 'h2', '14:00', '17:00');
    } else if (i === 3) {
      add(d, 'h1', '07:00', '09:00');
      add(d, 'h3', '09:30', '11:30');
      add(d, 'h2', '12:00', '14:00');
      add(d, 'h1', '14:30', '16:30');
    } else if (dow === 0 || dow === 3) {
      continue; // days off
    } else {
      add(d, dow === 5 ? 'h2' : 'h1', dow === 6 ? '08:00' : '09:00', dow === 6 ? '14:00' : '17:00');
    }
  }
  return out.sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
}

export function toISODate(d: Date) {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

const mins = (n: number) => Date.now() - n * 60_000;

/** Staff directory — fictional people for the demo (plus the existing app's test accounts). */
const FIRST = [
  'Ana',
  'Beatriz',
  'Carmen',
  'Daniela',
  'Elena',
  'Fatima',
  'Gabriela',
  'Hilda',
  'Isabel',
  'Josefina',
  'Karla',
  'Lucia',
  'Marta',
  'Norma',
  'Olivia',
  'Paula',
  'Rosa',
  'Sofia',
  'Teresa',
  'Valeria',
  'Ximena',
  'Yolanda',
  'Zoe',
  'Brenda',
  'Diana',
  'Irene',
  'Juana',
  'Leticia',
  'Mariela',
  'Pilar',
  'Raquel',
  'Silvia',
];
const LAST = [
  'Garcia',
  'Martinez',
  'Hernandez',
  'Lopez',
  'Gonzalez',
  'Perez',
  'Sanchez',
  'Ramirez',
  'Torres',
  'Flores',
  'Rivera',
  'Gomez',
  'Diaz',
  'Reyes',
  'Cruz',
  'Morales',
];
export const PEOPLE: Person[] = [
  { id: 'p-doris', name: 'Doris Clarillos', role: 'supervisor', hotelId: 'h1', onShift: true, online: true },
  { id: 'p-sandeep', name: 'Sandeep Neeli', role: 'general_manager', hotelId: 'h1', onShift: true, online: false },
  { id: 'p-consuelo', name: 'Consuelo Tello', role: 'housekeeper', hotelId: 'h1', onShift: true, online: true },
  ...FIRST.map((f, i) => ({
    id: `p-${i}`,
    name: `${f} ${LAST[(i * 7) % LAST.length]}`,
    role: (i % 11 === 0 ? 'supervisor' : 'housekeeper') as Person['role'],
    hotelId: ['h1', 'h2', 'h3'][i % 3],
    onShift: i % 3 !== 2,
    online: i % 4 === 0 || i % 5 === 1,
  })),
];

export const THREADS: ChatThread[] = [
  {
    id: 't-hk',
    kind: 'channel',
    name: 'housekeeping',
    members: 24,
    pinned: true,
    unread: 3,
    lastFrom: 'Consuelo',
    lastMessage: 'I can help with floor 2 after lunch',
    lastAt: mins(6),
  },
  {
    id: 't-ai',
    kind: 'assistant',
    name: 'noDrafts Assistant',
    subtitle: 'AI',
    pinned: true,
    unread: 0,
    lastMessage: 'Ask me anything about your rooms.',
    lastAt: mins(600),
  },
  {
    id: 't-front',
    kind: 'channel',
    name: 'front-desk',
    members: 9,
    muted: true,
    unread: 0,
    lastFrom: 'Leo',
    lastMessage: 'Linen delivery arrives at 2 PM',
    lastAt: mins(95),
  },
  {
    id: 't-laundry',
    kind: 'channel',
    name: 'laundry',
    members: 6,
    unread: 2,
    lastFrom: 'Rosa',
    lastMessage: 'Towels for floor 3 are ready 🧺',
    lastAt: mins(40),
  },
  {
    id: 't-doris',
    kind: 'direct',
    personId: 'p-doris',
    name: 'Doris Clarillos',
    subtitle: 'Supervisor',
    unread: 1,
    lastMessage: 'Great job today 👏',
    lastAt: mins(22),
  },
  {
    id: 't-sandeep',
    kind: 'direct',
    personId: 'p-sandeep',
    name: 'Sandeep Neeli',
    subtitle: 'General Manager',
    unread: 0,
    lastMine: true,
    lastStatus: 'read',
    lastMessage: 'Thanks!',
    lastAt: mins(300),
  },
  {
    id: 't-consuelo',
    kind: 'direct',
    personId: 'p-consuelo',
    name: 'Consuelo Tello',
    subtitle: 'Housekeeper',
    unread: 0,
    lastMine: true,
    lastStatus: 'delivered',
    lastMessage: 'Ok, see you there',
    lastAt: mins(1440),
  },
  { id: 't-p0', kind: 'direct', personId: 'p-0', name: 'Ana Garcia', unread: 0, lastMessage: 'Can you swap Friday?', lastAt: mins(2900) },
  {
    id: 't-p4',
    kind: 'direct',
    personId: 'p-4',
    name: `${FIRST[4]} ${LAST[(4 * 7) % LAST.length]}`,
    unread: 4,
    lastMessage: 'Where are the extra pillows?',
    lastAt: mins(14),
  },
];

export const MESSAGES: ChatMessage[] = [
  { id: 'm1', threadId: 't-hk', fromMe: false, author: 'Doris Clarillos', text: 'Good morning team ☀️', at: mins(60) },
  { id: 'm2', threadId: 't-hk', fromMe: true, author: 'Maria Lopez', text: '👍 OK', at: mins(58), status: 'read' },
  { id: 'm3', threadId: 't-hk', fromMe: false, author: 'Doris Clarillos', text: 'Room 204 needs early check-in, please do first', at: mins(8) },
  { id: 'm3b', threadId: 't-hk', fromMe: false, author: 'Consuelo Tello', text: 'I can help with floor 2 after lunch', at: mins(6) },
  { id: 'm4', threadId: 't-doris', fromMe: false, author: 'Doris Clarillos', text: 'Great job today 👏', at: mins(22) },
  { id: 'm5', threadId: 't-ai', fromMe: false, author: 'noDrafts Assistant', text: 'Ask me anything about your rooms.', at: mins(600) },
  { id: 'm6', threadId: 't-front', fromMe: false, author: 'Leo Park', text: 'Linen delivery arrives at 2 PM', at: mins(95) },
  { id: 'm7', threadId: 't-laundry', fromMe: false, author: 'Rosa Torres', text: 'Dryer 2 is fixed 🙌', at: mins(70) },
  { id: 'm8', threadId: 't-laundry', fromMe: false, author: 'Rosa Torres', text: 'Towels for floor 3 are ready 🧺', at: mins(40) },
  { id: 'm9', threadId: 't-sandeep', fromMe: false, author: 'Sandeep Neeli', text: 'Room 110 guest said it was spotless', at: mins(305) },
  { id: 'm10', threadId: 't-sandeep', fromMe: true, author: 'Maria Lopez', text: 'Thanks!', at: mins(300), status: 'read' },
  { id: 'm11', threadId: 't-consuelo', fromMe: false, author: 'Consuelo Tello', text: 'Meet at the laundry room at 1?', at: mins(1450) },
  { id: 'm12', threadId: 't-consuelo', fromMe: true, author: 'Maria Lopez', text: 'Ok, see you there', at: mins(1440), status: 'delivered' },
  { id: 'm13', threadId: 't-p0', fromMe: false, author: 'Ana Garcia', text: 'Can you swap Friday?', at: mins(2900) },
  { id: 'm14', threadId: 't-p4', fromMe: false, author: 'Elena Diaz', text: 'Hi Maria 👋', at: mins(16) },
  { id: 'm15', threadId: 't-p4', fromMe: false, author: 'Elena Diaz', text: 'Where are the extra pillows?', at: mins(14) },
];
