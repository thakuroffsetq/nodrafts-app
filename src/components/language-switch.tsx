import type { Language } from '@/data/types';
import { useI18n } from '@/i18n';

import { Segmented } from './segmented';

/** Flags make the language choice recognisable without reading. */
export function LanguageSwitch({ tall }: { tall?: boolean }) {
  const { lang, setLang } = useI18n();
  return (
    <Segmented<Language>
      tall={tall}
      value={lang}
      onChange={setLang}
      items={[
        { id: 'en', label: 'English', lead: '🇺🇸' },
        { id: 'es', label: 'Español', lead: '🇲🇽' },
      ]}
    />
  );
}
