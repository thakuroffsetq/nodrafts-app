/**
 * App icon set — Lucide (same icons as lucide.dev / lucide-animated), drawn natively
 * with react-native-svg so it works on iOS, Android and web.
 *
 * Each icon has a small "lucide-animated" style motion. Because phones have no hover,
 * the motion plays when `play` changes to a truthy value (tap, tab focus, selection),
 * or continuously with `loop`.
 */
import {
  ArrowLeft,
  Download,
  Smartphone,
  ChevronUp,
  Coffee,
  CircleStop,
  Undo2,
  BellOff,
  Pin,
  SquarePen,
  Send,
  Bath,
  Camera,
  Hammer,
  PackageX,
  ImagePlus,
  ListChecks,
  Pencil,
  Phone,
  Plus,
  ShieldExclamationPoint,
  SignalHigh,
  SignalLow,
  SignalMedium,
  SoapDispenserDroplet,
  Trash,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  Bed,
  BedDouble,
  BedSingle,
  BrushCleaning,
  Bug,
  Building,
  Calendar,
  CalendarCheck,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleExclamationPoint,
  CircleQuestionMark,
  DoorOpen,
  Eye,
  EyeOff,
  FileText,
  FingerprintPattern,
  Flame,
  Hand,
  Hash,
  Hotel,
  Hourglass,
  IdCard,
  Info,
  Languages,
  Layers,
  LifeBuoy,
  LocateFixed,
  Lock,
  LogOut,
  Luggage,
  Mail,
  MapPin,
  MapPinCheck,
  MapPinOff,
  MessageCircle,
  Moon,
  PartyPopper,
  Play,
  RotateCcw,
  ScanFace,
  Scroll,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sofa,
  Sparkles,
  StickyNote,
  Sun,
  Sunset,
  Timer,
  TriangleExclamationPoint,
  User,
  UserRoundX,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { Colors } from '@/constants/theme';

type Motion = 'wiggle' | 'pop' | 'nudgeRight' | 'nudgeLeft' | 'nudgeUp' | 'nudgeDown' | 'bounce' | 'flip' | 'spin' | 'pulse' | 'none';

const I = (C: LucideIcon, motion: Motion = 'pop') => ({ C, motion });

/** Semantic name → Lucide glyph + its motion. */
const ICONS = {
  // navigation / arrows
  'arrow-left': I(ArrowLeft, 'nudgeLeft'),
  'arrow-right': I(ArrowRight, 'nudgeRight'),
  'arrow-up': I(ArrowUp, 'nudgeUp'),
  'chevron-left': I(ChevronLeft, 'nudgeLeft'),
  'chevron-right': I(ChevronRight, 'nudgeRight'),
  'chevron-down': I(ChevronDown, 'nudgeDown'),
  'chevron-up': I(ChevronUp, 'nudgeUp'),
  close: I(X, 'spin'),
  'swap-horizontal': I(ArrowLeftRight, 'nudgeRight'),

  // tabs
  bed: I(Bed, 'bounce'),
  'bed-outline': I(Bed, 'bounce'),
  calendar: I(CalendarCheck, 'wiggle'),
  'calendar-blank-outline': I(Calendar, 'wiggle'),
  'calendar-check': I(CalendarCheck, 'wiggle'),
  chat: I(MessageCircle, 'wiggle'),
  'chat-outline': I(MessageCircle, 'wiggle'),
  account: I(User, 'bounce'),
  'account-outline': I(User, 'bounce'),

  // rooms & status
  broom: I(BrushCleaning, 'wiggle'),
  'timer-sand': I(Hourglass, 'flip'),
  'timer-outline': I(Timer, 'wiggle'),
  'check-circle': I(CircleCheck, 'pop'),
  'check-circle-outline': I(CircleCheck, 'pop'),
  'check-decagram-outline': I(BadgeCheck, 'pop'),
  'hand-back-left-outline': I(Hand, 'wiggle'),
  'bag-suitcase-outline': I(Luggage, 'bounce'),
  'bed-king-outline': I(BedDouble, 'bounce'),
  'bed-queen-outline': I(BedDouble, 'bounce'),
  'bed-double-outline': I(BedDouble, 'bounce'),
  'bed-outline-single': I(BedSingle, 'bounce'),
  'sofa-outline': I(Sofa, 'bounce'),
  stairs: I(Layers, 'bounce'),
  fire: I(Flame, 'pulse'),
  'note-text-outline': I(StickyNote, 'wiggle'),
  play: I(Play, 'nudgeRight'),
  check: I(Check, 'pop'),
  'check-bold': I(Check, 'pop'),
  'check-all': I(CheckCheck, 'pop'),
  restore: I(RotateCcw, 'spin'),
  undo: I(Undo2, 'nudgeRight'),
  coffee: I(Coffee, 'wiggle'),
  download: I(Download, 'nudgeDown'),
  smartphone: I(Smartphone, 'wiggle'),
  stop: I(CircleStop, 'pop'),
  'door-open': I(DoorOpen, 'wiggle'),

  // checklist tasks
  bath: I(Bath, 'bounce'),
  soap: I(SoapDispenserDroplet, 'bounce'),
  trash: I(Trash, 'wiggle'),
  'list-checks': I(ListChecks, 'pop'),

  // report form
  camera: I(Camera, 'pop'),
  'image-plus': I(ImagePlus, 'pop'),
  hammer: I(Hammer, 'wiggle'),
  'package-x': I(PackageX, 'wiggle'),
  'shield-alert': I(ShieldExclamationPoint, 'wiggle'),
  'signal-low': I(SignalLow, 'pop'),
  'signal-medium': I(SignalMedium, 'pop'),
  'signal-high': I(SignalHigh, 'pop'),
  plus: I(Plus, 'spin'),
  send: I(Send, 'nudgeRight'),
  pin: I(Pin, 'wiggle'),
  'bell-off': I(BellOff, 'wiggle'),
  compose: I(SquarePen, 'wiggle'),
  pencil: I(Pencil, 'wiggle'),
  phone: I(Phone, 'wiggle'),

  // problems / misc objects
  'hammer-wrench': I(Wrench, 'wiggle'),
  'alert-outline': I(TriangleExclamationPoint, 'wiggle'),
  'alert-circle-outline': I(CircleExclamationPoint, 'wiggle'),
  'bug-outline': I(Bug, 'wiggle'),
  'wallet-outline': I(Wallet, 'bounce'),
  'paper-roll-outline': I(Scroll, 'bounce'),
  'cart-outline': I(ShoppingCart, 'nudgeRight'),
  shimmer: I(Sparkles, 'pop'),
  creation: I(Sparkles, 'pop'),
  'party-popper': I(PartyPopper, 'wiggle'),
  'card-account-details-outline': I(IdCard, 'pop'),
  'office-building-outline': I(Building, 'bounce'),
  hotel: I(Hotel, 'bounce'),

  // location
  'crosshairs-gps': I(LocateFixed, 'spin'),
  'map-marker-outline': I(MapPin, 'bounce'),
  'map-marker-check-outline': I(MapPinCheck, 'bounce'),
  'map-marker-off-outline': I(MapPinOff, 'wiggle'),
  'map-marker-radius-outline': I(MapPin, 'bounce'),

  // auth & account
  'email-outline': I(Mail, 'wiggle'),
  'lock-outline': I(Lock, 'wiggle'),
  'eye-outline': I(Eye, 'pop'),
  'eye-off-outline': I(EyeOff, 'pop'),
  'face-recognition': I(ScanFace, 'pop'),
  fingerprint: I(FingerprintPattern, 'pop'),
  'account-switch-outline': I(UserRoundX, 'wiggle'),
  'help-circle-outline': I(CircleQuestionMark, 'wiggle'),
  'information-outline': I(Info, 'pop'),
  logout: I(LogOut, 'nudgeRight'),
  lifebuoy: I(LifeBuoy, 'spin'),
  'shield-check-outline': I(ShieldCheck, 'pop'),
  'file-document-outline': I(FileText, 'wiggle'),
  translate: I(Languages, 'wiggle'),

  // chat
  magnify: I(Search, 'wiggle'),
  pound: I(Hash, 'pop'),

  // time of day
  'weather-sunny': I(Sun, 'spin'),
  'weather-sunset-up': I(Sunset, 'bounce'),
  'weather-night': I(Moon, 'wiggle'),
} as const;

export type IconName = keyof typeof ICONS;

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  /** Plays the icon's motion when mounted with, or changed to, a truthy value (e.g. a tap counter or `focused`). */
  play?: unknown;
  /** Plays the motion once when the icon mounts. */
  playOnMount?: boolean;
  /** Repeats the motion continuously (e.g. a live timer). */
  loop?: boolean;
}

export function Icon({ name, size = 24, color = Colors.ink, strokeWidth, play, playOnMount, loop }: IconProps) {
  const { C, motion } = ICONS[name];
  const [v] = useState(() => new Animated.Value(0));

  // one-shot: replay whenever `play` becomes truthy (including on mount)
  const shouldPlay = !!play || !!playOnMount;
  useEffect(() => {
    if (motion === 'none' || loop || !shouldPlay) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: DURATION[motion], easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [play, shouldPlay, loop, motion, v]);

  // continuous
  useEffect(() => {
    if (!loop || motion === 'none') return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: DURATION[motion] * 1.6, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.delay(500),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [loop, motion, v]);

  return (
    <Animated.View style={{ width: size, height: size, transform: transformFor(motion, v, size) }}>
      <C size={size} color={color} strokeWidth={strokeWidth ?? (size >= 28 ? 1.9 : 2.1)} absoluteStrokeWidth={false} />
    </Animated.View>
  );
}

const DURATION: Record<Motion, number> = {
  wiggle: 520,
  pop: 380,
  nudgeRight: 380,
  nudgeLeft: 380,
  nudgeUp: 380,
  nudgeDown: 380,
  bounce: 520,
  flip: 700,
  spin: 600,
  pulse: 700,
  none: 0,
};

function transformFor(m: Motion, v: Animated.Value, size: number) {
  const d = Math.max(3, size * 0.16);
  switch (m) {
    case 'wiggle':
      return [{ rotate: v.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: ['0deg', '-14deg', '12deg', '-8deg', '4deg', '0deg'] }) }];
    case 'pop':
      return [{ scale: v.interpolate({ inputRange: [0, 0.4, 0.7, 1], outputRange: [1, 1.25, 0.94, 1] }) }];
    case 'pulse':
      return [{ scale: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.18, 1] }) }];
    case 'nudgeRight':
      return [{ translateX: v.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, d, 0] }) }];
    case 'nudgeLeft':
      return [{ translateX: v.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, -d, 0] }) }];
    case 'nudgeUp':
      return [{ translateY: v.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, -d, 0] }) }];
    case 'nudgeDown':
      return [{ translateY: v.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, d, 0] }) }];
    case 'bounce':
      return [{ translateY: v.interpolate({ inputRange: [0, 0.3, 0.55, 0.8, 1], outputRange: [0, -d, 0, -d * 0.35, 0] }) }];
    case 'flip':
      return [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }];
    case 'spin':
      return [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }];
    default:
      return [];
  }
}
