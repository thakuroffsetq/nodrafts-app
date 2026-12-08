import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors, Font, fz, hexA, Radius, shadowSm, Space, sz, Type } from '@/constants/theme';
import type { IssueKind, IssueReport, Severity } from '@/data/types';
import { useI18n } from '@/i18n';
import { haptic } from '@/services/haptics';

import { BigButton } from './big-button';
import { Icon } from './icon';
import { Illo } from './illo';
import { Appear } from './motion';
import { PressableScale } from './pressable-scale';
import { Sheet } from './sheet';
import { ISSUES, SEVERITY } from './status';

const MAX_PHOTOS = 10;

/**
 * Incident report — same fields as the existing app (category, severity, details,
 * action taken, up to 10 photos). Step 1 is one tap on a picture; everything in
 * step 2 is optional, so the quickest report is: tap category → Send.
 */
export function ReportSheet({ visible, onClose, onSend }: { visible: boolean; onClose: () => void; onSend: (r: IssueReport) => Promise<void> }) {
  const { t } = useI18n();
  const [kind, setKind] = useState<IssueKind | null>(null);
  const [severity, setSeverity] = useState<Severity>('medium');
  const [details, setDetails] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [sending, setSending] = useState(false);

  const reset = () => {
    setKind(null);
    setSeverity('medium');
    setDetails('');
    setActionTaken('');
    setPhotos([]);
    setSending(false);
  };
  const close = () => {
    onClose();
    setTimeout(reset, 250);
  };

  const addPhotos = async (source: 'camera' | 'library') => {
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return;
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return;
      }
      const opts: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.6,
        allowsMultipleSelection: source === 'library',
        selectionLimit: room,
      };
      const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled) return;
      haptic.tap();
      setPhotos((p) => [...p, ...res.assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));
    } catch {
      // camera unavailable (e.g. desktop web) — ignore
    }
  };

  const send = async () => {
    if (!kind) return;
    setSending(true);
    await onSend({ kind, severity, details: details.trim() || undefined, actionTaken: actionTaken.trim() || undefined, photos });
    close();
  };

  const picked = ISSUES.find((i) => i.kind === kind);

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={kind ? t('report.title') : t('room.reportTitle')}
      scroll={!!kind}
      footer={kind ? <BigButton label={t('report.send')} icon="send" onPress={send} loading={sending} /> : undefined}>
      {!kind || !picked ? (
        /* Step 1 — what happened (one tap) */
        <View style={styles.grid}>
          {ISSUES.map((i, n) => (
            <Appear key={i.kind} from="scale" delay={60 + n * 35} style={styles.cell}>
              <PressableScale
                onPress={() => {
                  haptic.select();
                  setKind(i.kind);
                }}
                style={[styles.tile, shadowSm]}
                accessibilityRole="button"
                accessibilityLabel={t(i.label)}>
                <Illo name={i.illo} size={sz(56)} tint={i.tint} />
                <Text style={styles.tileText} numberOfLines={2}>
                  {t(i.label)}
                </Text>
              </PressableScale>
            </Appear>
          ))}
        </View>
      ) : (
        /* Step 2 — optional detail, then send */
        <View style={{ gap: Space.xl }}>
          <Appear from="right" distance={16}>
            <View style={[styles.picked, shadowSm]}>
              <Illo name={picked.illo} size={sz(44)} tint={picked.tint} />
              <Text style={styles.pickedText}>{t(picked.label)}</Text>
              <PressableScale onPress={() => setKind(null)} style={styles.change} accessibilityRole="button">
                <Text style={styles.changeText}>{t('report.change')}</Text>
              </PressableScale>
            </View>
          </Appear>

          <View style={{ gap: Space.sm }}>
            <Text style={styles.label}>{t('report.severity')}</Text>
            <View style={styles.sevRow}>
              {SEVERITY.map((s) => {
                const on = severity === s.id;
                return (
                  <PressableScale
                    key={s.id}
                    feedback={false}
                    onPress={() => {
                      haptic.select();
                      setSeverity(s.id);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    style={[styles.sev, on && { backgroundColor: s.tint.bg, borderColor: s.tint.fg }]}>
                    <Icon name={s.icon} size={sz(20)} color={on ? s.tint.fg : Colors.inkFaint} strokeWidth={2.4} play={on} />
                    <Text style={[styles.sevText, on && { color: s.tint.fg }]}>{t(s.label)}</Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          <View style={{ gap: Space.sm }}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>{t('report.photos')}</Text>
              <Text style={styles.hint}>
                {photos.length}/{MAX_PHOTOS}
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.sm }}>
              {Platform.OS !== 'web' && photos.length < MAX_PHOTOS && (
                <PhotoButton icon="camera" label={t('report.camera')} onPress={() => addPhotos('camera')} />
              )}
              {photos.length < MAX_PHOTOS && <PhotoButton icon="image-plus" label={t('report.gallery')} onPress={() => addPhotos('library')} />}
              {photos.map((uri, i) => (
                <Appear key={uri} from="scale">
                  <View style={styles.thumbWrap}>
                    <Image source={{ uri }} style={styles.thumb} contentFit="cover" />
                    <PressableScale
                      feedback={false}
                      onPress={() => {
                        haptic.soft();
                        setPhotos((p) => p.filter((_, j) => j !== i));
                      }}
                      style={styles.thumbX}
                      accessibilityLabel="Remove photo">
                      <Icon name="close" size={sz(14)} color={Colors.white} strokeWidth={3} />
                    </PressableScale>
                  </View>
                </Appear>
              ))}
            </ScrollView>
          </View>

          <Field label={t('report.details')} placeholder={t('report.detailsPh')} value={details} onChange={setDetails} />
          <Field label={t('report.action')} placeholder={t('report.actionPh')} value={actionTaken} onChange={setActionTaken} />
        </View>
      )}
    </Sheet>
  );
}

function PhotoButton({ icon, label, onPress }: { icon: 'camera' | 'image-plus'; label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} style={styles.photoBtn} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={sz(24)} color={Colors.accent} />
      <Text style={styles.photoBtnText}>{label}</Text>
    </PressableScale>
  );
}

function Field({ label, placeholder, value, onChange }: { label: string; placeholder: string; value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: Space.sm }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.inkFaint}
        selectionColor={Colors.accent}
        multiline
        {...(Platform.OS === 'web' ? { rows: 2 } : {})}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, focused && styles.inputFocused]}
      />
    </View>
  );
}

const THUMB = sz(76);

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  cell: { width: '30%', flexGrow: 1 },
  tile: {
    height: sz(124),
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    padding: Space.sm,
  },
  tileText: { ...Type.caption, fontFamily: Font.semibold, fontSize: fz(14), color: Colors.ink, textAlign: 'center' },

  picked: { flexDirection: 'row', alignItems: 'center', gap: Space.md, backgroundColor: Colors.card, borderRadius: Radius.lg, padding: Space.md },
  pickedText: { ...Type.bodyStrong, color: Colors.ink, flex: 1 },
  change: { paddingHorizontal: Space.md, height: sz(36), borderRadius: Radius.pill, backgroundColor: Colors.accentSoft, justifyContent: 'center' },
  changeText: { fontFamily: Font.semibold, fontSize: fz(14), color: Colors.accent },

  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { ...Type.callout, fontFamily: Font.semibold, color: Colors.ink, marginLeft: 2 },
  hint: { ...Type.caption, color: Colors.inkFaint, marginLeft: 2 },

  sevRow: { flexDirection: 'row', gap: Space.sm },
  sev: {
    flex: 1,
    height: sz(52),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: sz(6),
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.hairline,
  },
  sevText: { fontFamily: Font.semibold, fontSize: fz(15), color: Colors.inkSoft },

  photoBtn: {
    width: THUMB,
    height: THUMB,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.accentLine,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  photoBtnText: { fontFamily: Font.semibold, fontSize: fz(11), color: Colors.accent },
  thumbWrap: { width: THUMB, height: THUMB },
  thumb: { width: THUMB, height: THUMB, borderRadius: Radius.md },
  thumbX: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: sz(22),
    height: sz(22),
    borderRadius: sz(11),
    backgroundColor: hexA(Colors.shade, 0.7),
    alignItems: 'center',
    justifyContent: 'center',
  },

  input: {
    minHeight: sz(52),
    maxHeight: 120,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.hairline,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    fontFamily: Font.regular,
    fontSize: fz(16),
    color: Colors.ink,
    textAlignVertical: 'top',
    outlineStyle: 'none',
  } as object,
  inputFocused: { borderColor: Colors.accent },
});
