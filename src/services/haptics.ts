import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * One vocabulary for touch feedback, used everywhere.
 *
 *   soft     barely-there — undoing something, closing a sheet          (Soft)
 *   select   changing a choice — tabs, chips, segments, switches         (selection tick)
 *   tap      pressing any button, card or row                            (Light)
 *   snap     something clicks into place — a task ticked, a pill pinned  (Rigid)
 *   press    committing a main action — Start, Done, Send, Log in        (Medium)
 *   thud     a weighty arrival — the coin landing                        (Heavy)
 *   success  job done — room ready, report sent, logged in               (notification)
 *   warning  needs attention — validation, before log out                (notification)
 *   error    it failed — wrong password                                  (notification)
 *
 * iOS/Android use the Taptic engine via expo-haptics. In a phone browser, Android Chrome
 * gets short matching vibration patterns (iOS Safari has no vibration API, so it's silent).
 * A tiny guard stops two haptics in the same instant from stacking — the stronger one wins.
 */

const native = Platform.OS !== 'web';
const canVibrate = !native && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

let last = 0;
let lastWeight = 0;
const GUARD_MS = 40;

/** `weight`: within the guard window only a stronger haptic may replace a weaker one. */
function fire(weight: number, nativeFn: () => Promise<void>, webPattern: number | number[]) {
  const now = Date.now();
  if (now - last < GUARD_MS && weight <= lastWeight) return;
  last = now;
  lastWeight = weight;
  if (native) nativeFn().catch(() => {});
  else if (canVibrate) {
    try {
      navigator.vibrate(webPattern);
    } catch {
      // vibration blocked (no user gesture yet) — ignore
    }
  }
}

const impact = (s: Haptics.ImpactFeedbackStyle) => () => Haptics.impactAsync(s);
const notify = (t: Haptics.NotificationFeedbackType) => () => Haptics.notificationAsync(t);

export const haptic = {
  soft: () => fire(1, impact(Haptics.ImpactFeedbackStyle.Soft), 4),
  select: () => fire(2, () => Haptics.selectionAsync(), 6),
  tap: () => fire(3, impact(Haptics.ImpactFeedbackStyle.Light), 8),
  snap: () => fire(4, impact(Haptics.ImpactFeedbackStyle.Rigid), 12),
  press: () => fire(5, impact(Haptics.ImpactFeedbackStyle.Medium), 16),
  thud: () => fire(6, impact(Haptics.ImpactFeedbackStyle.Heavy), 26),
  success: () => fire(7, notify(Haptics.NotificationFeedbackType.Success), [14, 70, 22]),
  warning: () => fire(7, notify(Haptics.NotificationFeedbackType.Warning), [22, 90, 22]),
  error: () => fire(8, notify(Haptics.NotificationFeedbackType.Error), [30, 60, 30, 60, 30]),
};
