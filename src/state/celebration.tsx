/**
 * App-level "Nice work!" celebration.
 *
 * The room screen calls `start()` and navigates back; the celebration then plays on
 * top of every screen (see CelebrationHost in the root layout). When it ends, the coin
 * flies into the Rooms progress pill. Until it lands, `heldDone` keeps the pill at the
 * old count; `arrive()` releases it and bumps `pulse` so the pill celebrates too.
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

export interface CelebrationInfo {
  title: string;
  subtitle: string;
  /** e.g. "4 of 12 rooms done" */
  progress?: string;
  /** rooms done before / after this one */
  fromDone: number;
  toDone: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type MeasureFn = () => Promise<Rect | null>;

interface CelebrationValue {
  info: CelebrationInfo | null;
  /** While set, the progress pill should display this instead of the live count. */
  heldDone: number | null;
  /** Increments each time a coin lands in the pill. */
  pulse: number;
  start: (info: CelebrationInfo) => void;
  /** Keep the progress at this count (e.g. while the room screen closes), without any overlay. */
  hold: (done: number) => void;
  /** Let the progress move to the live count — it slides there smoothly (no pop, no flash). */
  release: () => void;
  /** The coin reached the pill: release the count and pulse. */
  arrive: () => void;
  /** Remove the overlay. */
  end: () => void;
  /**
   * Things the coin can fly into (big progress pill, compact ring) register where they are.
   * The coin picks the highest-priority one that is currently visible on screen.
   */
  registerTarget: (id: string, fn: MeasureFn | null, priority?: number) => void;
  measureTarget: MeasureFn;
}

const Ctx = createContext<CelebrationValue | null>(null);

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<CelebrationInfo | null>(null);
  const [heldDone, setHeldDone] = useState<number | null>(null);
  const [pulse, setPulse] = useState(0);
  const targets = useRef(new Map<string, { fn: MeasureFn; priority: number }>());

  const start = useCallback((i: CelebrationInfo) => {
    setHeldDone(i.fromDone);
    setInfo(i);
  }, []);
  const hold = useCallback((n: number) => setHeldDone(n), []);
  const release = useCallback(() => setHeldDone(null), []);
  const arrive = useCallback(() => {
    setHeldDone(null);
    setPulse((p) => p + 1);
  }, []);
  const end = useCallback(() => {
    setHeldDone(null);
    setInfo(null);
  }, []);
  const registerTarget = useCallback((id: string, fn: MeasureFn | null, priority = 0) => {
    if (fn) targets.current.set(id, { fn, priority });
    else targets.current.delete(id);
  }, []);
  const measureTarget = useCallback<MeasureFn>(async () => {
    const list = [...targets.current.values()].sort((a, b) => b.priority - a.priority);
    for (const t of list) {
      const r = await t.fn();
      // visible = has size and sits inside the window (not scrolled off the top, not hidden)
      if (r && r.width > 0 && r.height > 0 && r.y + r.height > 0) return r;
    }
    return null;
  }, []);

  const value = useMemo(
    () => ({ info, heldDone, pulse, start, hold, release, arrive, end, registerTarget, measureTarget }),
    [info, heldDone, pulse, start, hold, release, arrive, end, registerTarget, measureTarget]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCelebration() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCelebration must be used inside CelebrationProvider');
  return c;
}
