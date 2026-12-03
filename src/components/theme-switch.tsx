import { setTheme, THEME, type ThemeName } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Segmented } from './segmented';

/**
 * Colour theme picker for design review (web only — see theme.ts). Picking one reloads the page,
 * because every screen's styles are built from the theme when the app starts.
 */
export function ThemeSwitch() {
  const { t } = useI18n();
  return (
    <Segmented<ThemeName>
      tall
      value={THEME}
      onChange={setTheme}
      items={[
        { id: 'plum', label: t('theme.plum'), lead: '🟣' },
        { id: 'navy', label: t('theme.navy'), lead: '🔵' },
      ]}
    />
  );
}
