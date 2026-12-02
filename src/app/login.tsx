import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SoftGlow } from '@/components/soft-glow';
import { BigButton } from '@/components/big-button';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { GetAppCard } from '@/components/get-app-card';
import { Icon } from '@/components/icon';
import { Illo } from '@/components/illo';
import { LanguageSwitch } from '@/components/language-switch';
import { Logo } from '@/components/logo';
import { Appear, useShake } from '@/components/motion';
import { PressableScale } from '@/components/pressable-scale';
import { usePlay } from '@/components/use-play';
import type { IconName } from '@/components/status';
import { Colors, Font, fz, Radius, shadowSm, Space, sz, Type } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { authenticate, BIO_METHOD, getBiometricKind, type BiometricKind } from '@/services/biometrics';
import { haptic } from '@/services/haptics';
import { useApp } from '@/state/app-context';
import { useFitScroll } from '@/hooks/use-fit-scroll';

export default function LoginScreen() {
  const fit = useFitScroll();
  const { t } = useI18n();
  const { boot, rememberedName, login, unlock, forgetDevice, selectHotel } = useApp();

  // DEV ONLY (simulator/screenshot testing): `nodrafts://login?demo=1` signs in with the demo account.
  // __DEV__ is false in release builds and on the website, so this never ships to users.
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  useEffect(() => {
    if (__DEV__ && demo === '1' && boot === 'signedOut')
      login('maria@hotel.com', 'clean123')
        .then(() => selectHotel('h1'))
        .catch(() => {});
  }, [demo, boot, login, selectHotel]);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  /** nudge the page up by dy (used to keep the Log in button above the keyboard) */
  const scrollBy = useCallback((dy: number) => scrollRef.current?.scrollTo({ y: offset.current + dy, animated: true }), []);

  const [bioKind, setBioKind] = useState<BiometricKind>('none');
  const [usePassword, setUsePassword] = useState(false);
  const locked = boot === 'locked' && bioKind !== 'none' && !usePassword;

  useEffect(() => {
    getBiometricKind().then(setBioKind);
  }, []);

  // Remembered device: open Face ID / fingerprint automatically.
  const triedAuto = useRef(false);
  const [unlocking, setUnlocking] = useState(false);
  const runBiometric = useCallback(async () => {
    setUnlocking(true);
    const ok = await authenticate(t('login.bioPrompt'), t('login.usePassword'));
    if (ok) {
      haptic.success();
      try {
        await unlock();
        return;
      } catch {
        setUsePassword(true);
      }
    }
    setUnlocking(false);
  }, [t, unlock]);

  useEffect(() => {
    if (locked && !triedAuto.current) {
      triedAuto.current = true;
      runBiometric();
    }
  }, [locked, runBiometric]);

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScrollView
          {...fit.props}
          ref={scrollRef}
          onScroll={(e) => {
            offset.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: insets.top + Space.md,
              paddingBottom: insets.bottom + Space.xl,
            },
          ]}
          keyboardShouldPersistTaps="handled">
          <View style={styles.inner}>
            <View style={styles.topBar}>
              <Logo size={sz(24)} color={Colors.plum} />
            </View>
            <LanguageSwitch />

            {/* Hero */}
            <Appear from="scale" duration={500} style={styles.hero}>
              <SoftGlow width={sz(300)} color="#5B90E6" opacity={0.22} style={styles.heroGlow} />
              <Illo name="hotel" size={sz(170)} tint={Colors.violet} />
            </Appear>
            <Appear delay={80}>
              <Text style={styles.title}>{locked && rememberedName ? t('login.welcomeBack', { name: rememberedName }) : t('login.hello')}</Text>
              <Text style={styles.sub}>{t('login.sub')}</Text>
            </Appear>

            <Appear key={locked ? 'locked' : 'form'} delay={160} style={{ marginTop: Space.xxl }}>
              {locked ? (
                <LockedPanel kind={bioKind} busy={unlocking} onUnlock={runBiometric} onPassword={() => setUsePassword(true)} onNotYou={forgetDevice} />
              ) : (
                <PasswordForm
                  scrollBy={scrollBy}
                  onSubmit={login}
                  bioKind={boot === 'locked' ? bioKind : 'none'}
                  onBiometric={() => {
                    setUsePassword(false);
                    runBiometric();
                  }}
                />
              )}
            </Appear>

            {/* web only: install the real Android app */}
            <View style={{ marginTop: Space.xl }}>
              <GetAppCard />
            </View>

            <Legal />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {/* content scrolls under the status bar when the keyboard lifts the form — keep the clock readable */}
      <View pointerEvents="none" style={[styles.statusShield, { height: insets.top }]} />
    </View>
  );
}

function LockedPanel({
  kind,
  busy,
  onUnlock,
  onPassword,
  onNotYou,
}: {
  kind: BiometricKind;
  busy: boolean;
  onUnlock: () => void;
  onPassword: () => void;
  onNotYou: () => void;
}) {
  const { t } = useI18n();
  const method = kind === 'none' ? null : BIO_METHOD[kind];
  return (
    <View style={{ gap: Space.lg }}>
      <BigButton
        size="xl"
        label={t('login.useBio', { method: method ? t(method.name) : '' })}
        icon={method?.icon ?? 'fingerprint'}
        onPress={onUnlock}
        loading={busy}
      />
      <View style={styles.linksRow}>
        <TextLink icon="lock-outline" label={t('login.usePassword')} onPress={onPassword} />
        <TextLink icon="account-switch-outline" label={t('login.notYou')} onPress={onNotYou} muted />
      </View>
    </View>
  );
}

function PasswordForm({
  scrollBy,
  onSubmit,
  bioKind,
  onBiometric,
}: {
  scrollBy: (dy: number) => void;
  onSubmit: (email: string, password: string) => Promise<void>;
  bioKind: BiometricKind;
  onBiometric: () => void;
}) {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const passRef = useRef<TextInputInstance>(null);
  const [shakeStyle, shake] = useShake();
  const [eyeTaps, eyeTap] = usePlay();
  useWebAutofillStyle();

  // Keyboard up: the focused field is lifted above it, but the Log in button would stay hidden.
  // Scroll just enough to show the button too, so she can type and tap without closing the keyboard.
  const goRef = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sub = Keyboard.addListener('keyboardDidShow', (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        goRef.current?.measureInWindow((_x, y, _w, h) => {
          const over = y + h + Space.md - e.endCoordinates.screenY;
          if (over > 0) scrollBy(over);
        });
      }, 120);
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [scrollBy]);

  const submit = async () => {
    if (!email.trim() || !password) {
      haptic.warning();
      shake();
      setError(t('login.empty'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit(email, password);
      haptic.success();
    } catch {
      haptic.error();
      shake();
      setError(t('login.error'));
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: Space.lg }}>
      <Animated.View style={[{ gap: Space.lg }, shakeStyle]}>
        <Field
          icon="email-outline"
          label={t('login.email')}
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            setError(null);
          }}
          placeholder={t('login.emailPh')}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => passRef.current?.focus()}
          invalid={!!error}
        />
        <Field
          ref={passRef}
          icon="lock-outline"
          label={t('login.password')}
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            setError(null);
          }}
          placeholder={t('login.passwordPh')}
          secureTextEntry={!show}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
          invalid={!!error}
          right={
            <Pressable
              onPress={() => {
                haptic.select();
                eyeTap();
                setShow((s) => !s);
              }}
              hitSlop={12}
              style={styles.eye}
              accessibilityLabel={show ? 'Hide password' : 'Show password'}>
              <Icon name={show ? 'eye-off-outline' : 'eye-outline'} size={sz(24)} color={Colors.inkFaint} play={eyeTaps} />
            </Pressable>
          }
        />
      </Animated.View>

      {error ? (
        <Appear key={error} from="down" distance={6} duration={240}>
          <View style={styles.error} accessibilityLiveRegion="polite">
            <Icon name="alert-circle-outline" size={sz(20)} color={Colors.rose.fg} play={error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        </Appear>
      ) : null}

      <View ref={goRef} collapsable={false}>
        <BigButton label={t('login.go')} trailingIcon="arrow-right" onPress={submit} loading={busy} style={{ marginTop: Space.xs }} />
      </View>

      {bioKind !== 'none' && (
        <BigButton
          label={t('login.useBio', { method: t(BIO_METHOD[bioKind].name) })}
          icon={BIO_METHOD[bioKind].icon}
          variant="secondary"
          onPress={onBiometric}
        />
      )}

      <View style={styles.linksRow}>
        <TextLink icon="help-circle-outline" label={t('login.forgot')} onPress={() => setForgotOpen(true)} />
      </View>

      <View style={styles.demo}>
        <Icon name="information-outline" size={sz(16)} color={Colors.inkFaint} />
        <Text style={styles.demoText}>{t('login.demo')}</Text>
      </View>

      <ConfirmSheet
        visible={forgotOpen}
        onClose={() => setForgotOpen(false)}
        icon="help-circle-outline"
        tint={Colors.violet}
        title={t('login.forgot')}
        message={t('login.forgotHelp')}
      />
    </View>
  );
}

function TextLink({ icon, label, onPress, muted }: { icon: IconName; label: string; onPress: () => void; muted?: boolean }) {
  const c = muted ? Colors.inkSoft : Colors.plum;
  const [taps, tap] = usePlay();
  return (
    <PressableScale onPressIn={tap} onPress={onPress} hitSlop={12} style={styles.linkBtn}>
      <Icon name={icon} size={sz(18)} color={c} play={taps} />
      <Text style={[styles.link, { color: c }]}>{label}</Text>
    </PressableScale>
  );
}

type FieldProps = TextInputProps & {
  icon: IconName;
  label: string;
  right?: React.ReactNode;
  invalid?: boolean;
  ref?: React.Ref<TextInputInstance>;
};

/** Label above, one clean tall input with a leading icon. Focus = plum ring. */
function Field({ icon, label, right, invalid, ref, ...input }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const tone = invalid ? Colors.rose.fg : focused ? Colors.plum : Colors.inkFaint;
  return (
    <View style={{ gap: Space.sm }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.field, shadowSm, focused && styles.fieldFocused, invalid && styles.fieldInvalid]}>
        <Icon name={icon} size={sz(22)} color={tone} play={focused} />
        <TextInput
          ref={ref}
          {...input}
          accessibilityLabel={label}
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor={Colors.inkFaint}
          selectionColor={Colors.plum}
          style={styles.input}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
        />
        {right}
      </View>
    </View>
  );
}

/** Web only: stop Chrome's blue autofill background inside our white fields. */
function useWebAutofillStyle() {
  useEffect(() => {
    if (Platform.OS !== 'web' || document.getElementById('nd-autofill')) return;
    const el = document.createElement('style');
    el.id = 'nd-autofill';
    el.textContent =
      'input:-webkit-autofill,input:-webkit-autofill:hover,input:-webkit-autofill:focus{-webkit-box-shadow:0 0 0 1000px #fff inset!important;-webkit-text-fill-color:#121A28!important;caret-color:#2559C7;transition:background-color 99999s}';
    document.head.appendChild(el);
  }, []);
}

function Legal() {
  const { t } = useI18n();
  return (
    <View style={styles.legal}>
      <Text style={styles.legalText}>{t('legal.agree')}</Text>
      <View style={styles.legalLinks}>
        {(['legal.terms', 'legal.privacy', 'legal.support'] as const).map((k) => (
          <PressableScale key={k} accessibilityRole="link">
            <Text style={styles.legalLink}>{t(k)}</Text>
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  statusShield: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: Colors.bg },
  root: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flexGrow: 1, paddingHorizontal: Space.xl },
  inner: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    flex: 1,
    gap: Space.sm,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: sz(44),
    marginBottom: Space.sm,
  },

  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    height: sz(200),
    marginTop: Space.md,
  },
  heroGlow: { position: 'absolute' },
  title: { ...Type.display, color: Colors.ink, textAlign: 'center' },
  sub: { ...Type.body, color: Colors.inkSoft, textAlign: 'center' },

  fieldLabel: {
    ...Type.callout,
    fontFamily: Font.semibold,
    color: Colors.ink,
    marginLeft: 4,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    height: sz(60),
    paddingLeft: Space.lg + 2,
    paddingRight: Space.sm,
    borderRadius: Radius.lg,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.hairline,
  },
  fieldFocused: {
    borderColor: Colors.plum,
    boxShadow: '0 0 0 4px rgba(37,89,199,0.10)',
  } as object,
  fieldInvalid: {
    borderColor: Colors.rose.fg,
    boxShadow: '0 0 0 4px rgba(194,52,82,0.10)',
  } as object,
  input: {
    flex: 1,
    // web: an <input> has a built-in minimum width; without this it pushes the eye button out of the field
    minWidth: 0,
    height: '100%',
    fontFamily: Font.medium,
    fontSize: fz(18),
    color: Colors.ink,
    outlineStyle: 'none',
  } as object,
  eye: {
    width: sz(44),
    height: sz(44),
    alignItems: 'center',
    justifyContent: 'center',
  },

  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    backgroundColor: Colors.rose.bg,
    borderWidth: 1,
    borderColor: Colors.rose.border,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    borderRadius: Radius.md,
  },
  errorText: {
    ...Type.callout,
    fontFamily: Font.semibold,
    color: Colors.rose.fg,
    flex: 1,
  },

  linksRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Space.xl,
    flexWrap: 'wrap',
    marginTop: Space.xs,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(6),
    minHeight: sz(44),
  },
  link: { ...Type.callout, fontFamily: Font.semibold },

  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: sz(6),
    paddingVertical: Space.sm,
  },
  demoText: { ...Type.caption, color: Colors.inkFaint },

  legal: {
    marginTop: 'auto',
    alignItems: 'center',
    gap: sz(6),
    paddingTop: Space.xxl,
  },
  legalText: { ...Type.caption, color: Colors.inkFaint, textAlign: 'center' },
  legalLinks: { flexDirection: 'row', gap: Space.xl },
  legalLink: {
    ...Type.caption,
    fontFamily: Font.semibold,
    color: Colors.inkSoft,
  },
});
