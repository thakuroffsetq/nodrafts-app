import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, fz, glow, Radius, Space, sz, Type, type Tint } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { BigButton } from './big-button';
import { Icon } from './icon';
import { Sheet } from './sheet';
import type { IconName } from './status';

/**
 * Our own replacement for the system alert: a bottom sheet with a big icon, one short
 * sentence and big buttons — same look as every other pop-up in the app.
 * Without `confirm` it's a simple notice with a single "OK".
 */
export function ConfirmSheet({
  visible,
  onClose,
  icon,
  tint,
  title,
  message,
  confirm,
  cancelLabel,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  icon: IconName;
  tint: Tint;
  title: string;
  message?: string;
  confirm?: { label: string; icon?: IconName; variant?: 'primary' | 'danger' | 'success'; onPress: () => void };
  /** text for the safe button (default "Cancel") */
  cancelLabel?: string;
  /** extra content under the message (e.g. status pills) */
  children?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={styles.center}>
        <View style={[styles.badge, { backgroundColor: tint.bg, borderColor: tint.border }, glow(tint.fg, 0.14)]}>
          <Icon name={icon} size={sz(44)} color={tint.fg} playOnMount />
        </View>
        <Text style={styles.title}>{title}</Text>
        {message ? <Text style={styles.sub}>{message}</Text> : null}
        {children}
      </View>
      <View style={{ gap: Space.sm }}>
        {confirm ? (
          <>
            <BigButton
              label={confirm.label}
              icon={confirm.icon}
              variant={confirm.variant ?? 'primary'}
              onPress={() => {
                onClose();
                confirm.onPress();
              }}
            />
            <BigButton label={cancelLabel ?? t('common.cancel')} variant="ghost" onPress={onClose} />
          </>
        ) : (
          <BigButton label={t('common.ok')} onPress={onClose} />
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: Space.sm, marginBottom: Space.xl, paddingTop: Space.sm },
  badge: {
    width: sz(92),
    height: sz(92),
    borderRadius: Radius.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Space.sm,
  },
  title: { ...Type.title, fontSize: fz(24), color: Colors.ink, textAlign: 'center' },
  sub: { ...Type.body, color: Colors.inkSoft, textAlign: 'center', paddingHorizontal: Space.md },
});
