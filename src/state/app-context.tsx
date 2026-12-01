/**
 * Global app state: session, hotel selection and today's rooms.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { toISODate } from '@/data/mock';
import type { Hotel, Room, RoomStatus, User } from '@/data/types';
import { noneChecked } from '@/components/status';
import { api } from '@/services/api';
import { findNearestHotel, hasLocationPermission, withTimeout, type NearestResult } from '@/services/location';
import { storage } from '@/services/storage';

type BootState = 'loading' | 'signedOut' | 'locked' | 'signedIn';

interface AppValue {
  boot: BootState;
  user: User | null;
  /** First name of the last signed-in user (shown on the locked screen). */
  rememberedName: string | null;
  biometricEnabled: boolean;
  hotels: Hotel[];
  hotel: Hotel | null;
  rooms: Room[];
  roomsLoading: boolean;
  /** False until the current hotel's rooms have loaded at least once (show skeletons). */
  roomsReady: boolean;
  /** True when the current hotel was picked automatically from GPS. */
  hotelByLocation: boolean;
  /** Show the "use Face ID next time?" sheet. */
  offerBiometric: boolean;

  dismissBiometricOffer: () => void;
  login: (email: string, password: string) => Promise<void>;
  unlock: () => Promise<void>;
  logout: () => Promise<void>;
  forgetDevice: () => Promise<void>;
  setBiometricEnabled: (on: boolean) => void;
  selectHotel: (id: string, byLocation?: boolean) => void;
  refreshRooms: () => Promise<void>;
  setRoomStatus: (roomId: string, status: RoomStatus) => Promise<void>;
  setRoomChecks: (roomId: string, checks: boolean[]) => void;
}

const AppContext = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [boot, setBoot] = useState<BootState>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [rememberedName, setRememberedName] = useState<string | null>(null);
  const [biometricEnabled, setBio] = useState(false);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [roomsLoadedFor, setRoomsLoadedFor] = useState<string | null>(null);
  const [hotelByLocation, setHotelByLocation] = useState(false);
  const [offerBiometric, setOfferBiometric] = useState(false);

  const finishSignIn = useCallback(async (u: User) => {
    const list = await api.hotels(u);
    const saved = await storage.get('hotel');
    setHotels(list);
    let picked: string | null = list.length === 1 ? list[0].id : null;
    let byGps = false;
    // Several hotels: if location is already allowed, silently pick the one we're standing in.
    // Capped at 2s so a slow / missing GPS fix never blocks login.
    if (!picked && (await hasLocationPermission())) {
      const near = await withTimeout(findNearestHotel(list, false), 2000, { status: 'error' } as NearestResult);
      if (near.status === 'ok' && near.onSite) {
        picked = near.hotel.id;
        byGps = true;
      }
    }
    if (!picked && list.some((h) => h.id === saved)) picked = saved;
    setHotelId(picked);
    setHotelByLocation(byGps);
    setUser(u);
    setRememberedName(u.name.split(' ')[0]);
    storage.set('lastName', u.name.split(' ')[0]);
    setBoot('signedIn');
  }, []);

  // Boot: Face ID on → locked (unlock with face/finger); otherwise a saved session
  // signs straight back in, so a reload or app restart never logs you out.
  useEffect(() => {
    (async () => {
      const [token, bio, lastName] = await Promise.all([storage.get('token'), storage.get('biometric'), storage.get('lastName')]);
      setBio(bio === '1');
      setRememberedName(lastName);
      if (token && bio === '1') return setBoot('locked');
      if (token) {
        try {
          const s = await api.resume(token);
          await finishSignIn(s.user);
          return;
        } catch {
          await storage.set('token', null);
        }
      }
      setBoot('signedOut');
    })();
  }, [finishSignIn]);

  const login = useCallback(
    async (email: string, password: string) => {
      const s = await api.login(email, password);
      await storage.set('token', s.token);
      const bioOn = (await storage.get('biometric')) === '1';
      await finishSignIn(s.user);
      if (!bioOn) setOfferBiometric(true);
    },
    [finishSignIn]
  );

  const unlock = useCallback(async () => {
    const token = await storage.get('token');
    if (!token) throw new Error('no_token');
    const s = await api.resume(token);
    await finishSignIn(s.user);
  }, [finishSignIn]);

  /** Logout keeps the device remembered so Face ID works next time. */
  const logout = useCallback(async () => {
    setUser(null);
    setRooms([]);
    setBoot(biometricEnabled ? 'locked' : 'signedOut');
    if (!biometricEnabled) await storage.set('token', null);
  }, [biometricEnabled]);

  /** "Not you?" — wipe everything stored on this phone. */
  const forgetDevice = useCallback(async () => {
    await Promise.all([storage.set('token', null), storage.set('biometric', null), storage.set('lastName', null), storage.set('hotel', null)]);
    setBio(false);
    setRememberedName(null);
    setUser(null);
    setBoot('signedOut');
  }, []);

  const setBiometricEnabled = useCallback((on: boolean) => {
    setBio(on);
    storage.set('biometric', on ? '1' : null);
  }, []);

  const selectHotel = useCallback((id: string, byLocation = false) => {
    setHotelId(id);
    setHotelByLocation(byLocation);
    storage.set('hotel', id);
  }, []);

  const dismissBiometricOffer = useCallback(() => setOfferBiometric(false), []);

  const refreshRooms = useCallback(async () => {
    if (!hotelId) return;
    setRoomsLoading(true);
    try {
      setRooms(await api.rooms(hotelId, toISODate(new Date())));
    } finally {
      setRoomsLoading(false);
    }
  }, [hotelId]);

  // Load rooms whenever the hotel changes.
  useEffect(() => {
    if (boot !== 'signedIn' || !hotelId) return;
    let alive = true;
    api.rooms(hotelId, toISODate(new Date())).then((list) => {
      if (!alive) return;
      setRooms(list);
      setRoomsLoadedFor(hotelId);
    });
    return () => {
      alive = false;
    };
  }, [boot, hotelId]);

  const setRoomStatus = useCallback(async (roomId: string, status: RoomStatus) => {
    // Optimistic update so the big button responds instantly.
    setRooms((prev) =>
      prev.map((r) =>
        r.id === roomId
          ? {
              ...r,
              status,
              startedAt: status === 'in_progress' ? Date.now() : status === 'dirty' ? undefined : r.startedAt,
              checks: status === 'in_progress' ? noneChecked() : status === 'dirty' ? undefined : r.checks,
              finishedAt: status === 'clean' ? Date.now() : r.finishedAt,
            }
          : r
      )
    );
    const updated = await api.setRoomStatus(roomId, status);
    setRooms((prev) => prev.map((r) => (r.id === roomId ? updated : r)));
  }, []);

  const setRoomChecks = useCallback((roomId: string, checks: boolean[]) => {
    setRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, checks } : r)));
    api.setChecks(roomId, checks).catch(() => {});
  }, []);

  const hotel = hotels.find((h) => h.id === hotelId) ?? null;
  const roomsReady = !!hotelId && roomsLoadedFor === hotelId;

  const value = useMemo<AppValue>(
    () => ({
      boot,
      user,
      rememberedName,
      biometricEnabled,
      hotels,
      hotel,
      rooms,
      roomsLoading,
      roomsReady,
      hotelByLocation,
      offerBiometric,
      dismissBiometricOffer,
      login,
      unlock,
      logout,
      forgetDevice,
      setBiometricEnabled,
      selectHotel,
      refreshRooms,
      setRoomStatus,
      setRoomChecks,
    }),
    [
      boot,
      user,
      rememberedName,
      biometricEnabled,
      hotels,
      hotel,
      rooms,
      roomsLoading,
      roomsReady,
      hotelByLocation,
      offerBiometric,
      dismissBiometricOffer,
      login,
      unlock,
      logout,
      forgetDevice,
      setBiometricEnabled,
      selectHotel,
      refreshRooms,
      setRoomStatus,
      setRoomChecks,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
