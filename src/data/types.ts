/**
 * Domain types. These mirror what we expect from the backend; adjust once the
 * real room payload is confirmed (see services/api.ts).
 */

export type Role = 'housekeeper' | 'supervisor' | 'general_manager' | 'admin';

export type Language = 'en' | 'es';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  hotelIds: string[];
}

export interface Hotel {
  id: string;
  code: string;
  name: string;
  brand: string;
  city: string;
  /** Brand colour used for the logo tile until real logo assets are provided. */
  brandColor: string;
  /** Short monogram shown in the logo tile. */
  monogram: string;
  /** Optional remote logo URL (preferred over the monogram when present). */
  logoUrl?: string;
  latitude: number;
  longitude: number;
}

export type RoomStatus = 'dirty' | 'in_progress' | 'clean' | 'inspected' | 'dnd';

/** checkout = guest left (full clean). stayover = guest staying (light service). */
export type CleanType = 'checkout' | 'stayover';

export type BedType = 'king' | 'two_queens' | 'queen' | 'suite';

export interface Room {
  id: string;
  hotelId: string;
  number: string;
  floor: number;
  status: RoomStatus;
  cleanType: CleanType;
  bed: BedType;
  /** Early check-in / VIP — clean this one first. */
  rush: boolean;
  note?: string;
  startedAt?: number;
  finishedAt?: number;
  /** Checklist state, one entry per CHECKLIST task. Pre-checked when cleaning starts. */
  checks?: boolean[];
}

/** Same categories as the existing backend / old app. */
export type IssueKind = 'broken' | 'missing' | 'repair' | 'safety' | 'other';

export type Severity = 'low' | 'medium' | 'high';

export interface IssueReport {
  kind: IssueKind;
  severity: Severity;
  details?: string;
  actionTaken?: string;
  /** Local photo URIs (max 10). */
  photos: string[];
}

export interface Shift {
  id: string;
  hotelId: string;
  /** ISO date YYYY-MM-DD */
  date: string;
  start: string; // "09:00"
  end: string; // "17:00"
}

export type ChannelKind = 'channel' | 'direct' | 'assistant';

/** Someone in the staff directory (can be messaged even with no chat yet). */
export interface Person {
  id: string;
  name: string;
  role: Role;
  hotelId: string;
  /** Working a shift today (shown in the "On shift today" strip). */
  onShift: boolean;
  online: boolean;
}

export interface ChatThread {
  id: string;
  kind: ChannelKind;
  name: string;
  subtitle?: string;
  unread: number;
  lastMessage: string;
  lastAt: number;
  initials?: string;
  /** direct chats: who it's with */
  personId?: string;
  /** group chats: number of members */
  members?: number;
  pinned?: boolean;
  muted?: boolean;
  /** first name of whoever sent the last message (groups) */
  lastFrom?: string;
  /** the last message was mine → show its ticks */
  lastMine?: boolean;
  lastStatus?: MessageStatus;
}

/** sent ✓ (left my phone) · delivered ✓✓ (on their phone) · read ✓✓ blue */
export type MessageStatus = 'sent' | 'delivered' | 'read';

export interface ChatMessage {
  id: string;
  threadId: string;
  fromMe: boolean;
  author: string;
  text: string;
  at: number;
  /** Only for my messages: sent ✓ · delivered ✓✓ · read ✓✓ (blue). */
  status?: MessageStatus;
}
