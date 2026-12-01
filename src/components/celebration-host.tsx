import { useI18n } from '@/i18n';
import { useCelebration } from '@/state/celebration';

import { Celebration } from './celebration';

/** Renders the active celebration above every screen (mounted in the root layout). */
export function CelebrationHost() {
  const { t } = useI18n();
  const { info, measureTarget, arrive, end } = useCelebration();
  if (!info) return null;
  return (
    <Celebration
      key={`${info.title}-${info.subtitle}-${info.toDone}`}
      title={info.title}
      subtitle={info.subtitle}
      progress={info.progress}
      continueLabel={t('celebrate.continue')}
      measureTarget={measureTarget}
      onArrive={arrive}
      onEnd={end}
    />
  );
}
