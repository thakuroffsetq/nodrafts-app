import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, fz, glow, Radius, Space, sz, Type } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { BIO_METHOD, getBiometricKind, type BiometricKind } from '@/services/biometrics';
import { useApp } from '@/state/app-context';

import { BigButton } from './big-button';
import { Icon } from './icon';
import { Sheet } from './sheet';

/** After the first password login, offer Face ID / fingerprint once. */
export function BiometricOffer() {
  const { t } = useI18n();
  const { offerBiometric, dismissBiometricOffer, setBiometricEnabled } = useApp();
  const [kind, setKind] = useState<BiometricKind>('none');

  useEffect(() => {
    if (offerBiometric) getBiometricKind().then(setKind);
  }, [offerBiometric]);

  const visible = offerBiometric && kind !== 'none';
  const method = kind === 'none' ? null : BIO_METHOD[kind];

  return (
    <Sheet visible={visible} onClose={dismissBiometricOffer}>
      <View style={styles.center}>
        <View style={[styles.badge, glow(Colors.plum, 0.18)]}>
          <Icon name={method?.icon ?? 'fingerprint'} size={sz(52)} color={Colors.plum} />
        </View>
        <Text style={styles.title}>{t('bio.enableTitle')}</Text>
        <Text style={styles.sub}>{t('bio.enableUse', { method: method ? t(method.name) : '' })}</Text>
      </View>
      <View style={{ gap: Space.md }}>
        <BigButton
          label={t('common.yes')}
          icon="check-bold"
          onPress={() => {
            setBiometricEnabled(true);
            dismissBiometricOffer();
          }}
        />
        <BigButton label={t('common.no')} variant="ghost" onPress={dismissBiometricOffer} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: Space.sm, marginBottom: Space.xl },
  badge: {
    width: sz(104),
    height: sz(104),
    borderRadius: Radius.xl,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.plumLine,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Space.md,
  },
  title: { ...Type.title, fontSize: fz(24), color: Colors.ink, textAlign: 'center' },
  sub: { ...Type.body, color: Colors.inkSoft, textAlign: 'center' },
});
