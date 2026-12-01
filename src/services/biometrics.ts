import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import type { IconName } from '@/components/icon';
import type { StringKey } from '@/i18n/strings';

/**
 * The phone's own unlock method, named the way the phone names it:
 * iPhone → Face ID / Touch ID; Android → fingerprint, face recognition, iris, or several at once.
 */
export type BiometricKind = 'faceId' | 'touchId' | 'face' | 'fingerprint' | 'iris' | 'multi' | 'none';

/** Word + icon for each method (used on login, the "log in faster?" offer and the Me page). */
export const BIO_METHOD: Record<Exclude<BiometricKind, 'none'>, { name: StringKey; icon: IconName }> = {
  faceId: { name: 'bio.faceId', icon: 'face-recognition' },
  touchId: { name: 'bio.touchId', icon: 'fingerprint' },
  face: { name: 'bio.face', icon: 'face-recognition' },
  fingerprint: { name: 'bio.fingerprint', icon: 'fingerprint' },
  iris: { name: 'bio.iris', icon: 'eye-outline' },
  multi: { name: 'bio.multi', icon: 'fingerprint' },
};

/** Which phone unlock method is available and set up on this device. */
export async function getBiometricKind(): Promise<BiometricKind> {
  if (Platform.OS === 'web') return 'none';
  try {
    const [hasHardware, enrolled] = await Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()]);
    if (!hasHardware || !enrolled) return 'none';
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const T = LocalAuthentication.AuthenticationType;
    const face = types.includes(T.FACIAL_RECOGNITION);
    if (Platform.OS === 'ios') return face ? 'faceId' : 'touchId';
    // Android: many phones have several (fingerprint + face, sometimes iris) — the system prompt lets them choose
    if (types.length > 1) return 'multi';
    if (face) return 'face';
    if (types.includes(T.IRIS)) return 'iris';
    return 'fingerprint';
  } catch {
    return 'none';
  }
}

/** Shows the phone's own unlock prompt (Face ID, Touch ID, fingerprint, face…). Resolves true on success. */
export async function authenticate(promptMessage: string, cancelLabel: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel,
      disableDeviceFallback: false,
    });
    return res.success;
  } catch {
    return false;
  }
}
