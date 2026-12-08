/**
 * API layer.
 *
 * Every screen talks to the backend ONLY through the `api` object below.
 * Right now it is backed by in-memory mock data. To connect the real backend,
 * implement `HttpApi` (same interface) and switch `api` at the bottom of this file.
 */
import { DEMO_EMAIL, DEMO_PASSWORD, HOTELS, MESSAGES, MOCK_USER, PEOPLE, ROOMS, THREADS, buildShifts } from '@/data/mock';
import { allChecked } from '@/components/status';
import type { ChatMessage, ChatThread, Hotel, IssueReport, Person, Room, RoomStatus, Shift, User } from '@/data/types';

export interface Session {
  token: string;
  user: User;
}

export interface Api {
  login(email: string, password: string): Promise<Session>;
  /** Re-hydrate a session from a stored token (used after Face ID / fingerprint). */
  resume(token: string): Promise<Session>;
  hotels(user: User): Promise<Hotel[]>;
  rooms(hotelId: string, date: string): Promise<Room[]>;
  setRoomStatus(roomId: string, status: RoomStatus): Promise<Room>;
  /** Saves which checklist tasks are ticked. */
  setChecks(roomId: string, checks: boolean[]): Promise<Room>;
  /** Sends an incident report (category, severity, notes, photos) to the manager. */
  reportIssue(roomId: string, report: IssueReport): Promise<void>;
  shifts(userId: string): Promise<Shift[]>;
  threads(): Promise<ChatThread[]>;
  thread(id: string): Promise<ChatThread | null>;
  /** Everyone the user can message (staff directory). */
  people(): Promise<Person[]>;
  /** The direct chat with a person — created if it doesn't exist yet. */
  openDirect(personId: string): Promise<ChatThread>;
  messages(threadId: string): Promise<ChatMessage[]>;
  sendMessage(threadId: string, text: string): Promise<ChatMessage>;
}

/** Simulated network latency (kept realistic so loading skeletons are visible in the demo). */
const wait = (ms = 350) => new Promise((res) => setTimeout(res, ms));

class MockApi implements Api {
  private rooms_ = ROOMS.map((r) => ({ ...r }));
  private messages_ = [...MESSAGES];
  private threads_ = THREADS.map((t) => ({ ...t }));

  async login(email: string, password: string) {
    await wait(700);
    const ok = email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD;
    if (!ok) throw new Error('invalid_credentials');
    return { token: 'mock-token', user: MOCK_USER };
  }

  async resume(token: string) {
    await wait(300);
    if (token !== 'mock-token') throw new Error('expired');
    return { token, user: MOCK_USER };
  }

  async hotels(user: User) {
    await wait(200);
    return HOTELS.filter((h) => user.hotelIds.includes(h.id));
  }

  async rooms(hotelId: string, _date: string) {
    await wait(750);
    return this.rooms_.filter((r) => r.hotelId === hotelId).map((r) => ({ ...r }));
  }

  async setRoomStatus(roomId: string, status: RoomStatus) {
    await wait(250);
    const room = this.rooms_.find((r) => r.id === roomId);
    if (!room) throw new Error('not_found');
    room.status = status;
    if (status === 'in_progress') {
      room.startedAt = Date.now();
      room.checks = allChecked(); // tasks start ticked; the housekeeper unticks what she could not do
    }
    if (status === 'clean') room.finishedAt = Date.now();
    if (status === 'dirty') {
      room.startedAt = undefined;
      room.finishedAt = undefined;
    }
    return { ...room };
  }

  async setChecks(roomId: string, checks: boolean[]) {
    await wait(120);
    const room = this.rooms_.find((r) => r.id === roomId);
    if (!room) throw new Error('not_found');
    room.checks = [...checks];
    return { ...room };
  }

  async reportIssue(_roomId: string, _report: IssueReport) {
    await wait(400);
  }

  async shifts(_userId: string) {
    await wait(650);
    return buildShifts();
  }

  async threads() {
    await wait(600);
    return this.threads_.map((t) => ({ ...t })).sort((a, b) => b.lastAt - a.lastAt);
  }

  async thread(id: string) {
    await wait(60);
    const t = this.threads_.find((x) => x.id === id);
    return t ? { ...t } : null;
  }

  async people() {
    await wait(500);
    return [...PEOPLE].sort((a, b) => a.name.localeCompare(b.name));
  }

  async openDirect(personId: string) {
    await wait(80);
    let t = this.threads_.find((x) => x.personId === personId);
    if (!t) {
      const p = PEOPLE.find((x) => x.id === personId);
      t = { id: `t-${personId}`, kind: 'direct', personId, name: p?.name ?? 'Unknown', unread: 0, lastMessage: '', lastAt: Date.now() };
      this.threads_.push(t);
    }
    return { ...t };
  }

  async messages(threadId: string) {
    await wait(550);
    const thread = this.threads_.find((t) => t.id === threadId);
    if (thread) thread.unread = 0;
    return this.messages_.filter((m) => m.threadId === threadId);
  }

  async sendMessage(threadId: string, text: string) {
    await wait(150);
    const msg: ChatMessage = {
      id: `m-${Date.now()}`,
      threadId,
      fromMe: true,
      author: MOCK_USER.name,
      text,
      at: Date.now(),
      status: 'sent',
    };
    this.messages_.push(msg);
    const thread = this.threads_.find((t) => t.id === threadId);
    if (thread) {
      thread.lastMessage = text;
      thread.lastAt = msg.at;
      thread.lastMine = true;
      thread.lastFrom = undefined;
      thread.lastStatus = 'sent';
    }
    // Mock receipts (real app: pushed by the server): delivered, then read.
    const receipt = (status: 'delivered' | 'read', ms: number) =>
      setTimeout(() => {
        msg.status = status;
        if (thread && thread.lastAt === msg.at) thread.lastStatus = status;
      }, ms);
    receipt('delivered', 800);
    receipt('read', 2400);
    return { ...msg };
  }
}

export const api: Api = new MockApi();
