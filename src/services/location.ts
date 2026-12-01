import * as Location from 'expo-location';

import type { Hotel } from '@/data/types';

/** A hotel within this distance is treated as "you are here". */
export const ON_SITE_RADIUS_KM = 1.5;

export type NearestResult = { status: 'denied' } | { status: 'error' } | { status: 'ok'; hotel: Hotel; distanceKm: number; onSite: boolean };

function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Resolves to `fallback` if `p` takes longer than `ms`. GPS can hang (indoors, web, no fix). */
export function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const id = setTimeout(() => resolve(fallback), ms);
    p.then(
      (v) => {
        clearTimeout(id);
        resolve(v);
      },
      () => {
        clearTimeout(id);
        resolve(fallback);
      }
    );
  });
}

/** True if the user already allowed location (never shows a prompt). */
export async function hasLocationPermission() {
  try {
    const p = await withTimeout(Location.getForegroundPermissionsAsync(), 1500, null);
    return !!p?.granted;
  } catch {
    return false;
  }
}

/**
 * Finds the closest hotel to the phone.
 * `ask` = true shows the OS permission prompt if needed.
 */
export async function findNearestHotel(hotels: Hotel[], ask: boolean): Promise<NearestResult> {
  if (hotels.length === 0) return { status: 'error' };
  try {
    let perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted && ask && perm.canAskAgain) perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return { status: 'denied' };

    const pos =
      (await withTimeout(Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 }), 1500, null)) ??
      (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 8000, null));
    if (!pos) return { status: 'error' };
    const { latitude, longitude } = pos.coords;

    let best = hotels[0];
    let bestKm = Infinity;
    for (const h of hotels) {
      const km = haversineKm(latitude, longitude, h.latitude, h.longitude);
      if (km < bestKm) {
        best = h;
        bestKm = km;
      }
    }
    return { status: 'ok', hotel: best, distanceKm: bestKm, onSite: bestKm <= ON_SITE_RADIUS_KM };
  } catch {
    return { status: 'error' };
  }
}
