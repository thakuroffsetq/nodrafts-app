import { useI18n } from '@/i18n';

import { HotelPickerList } from './hotel-picker';
import { Sheet } from './sheet';

/** "Change hotel" as a bottom sheet, opened from Rooms and Profile. */
export function HotelSwitchSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Sheet visible={visible} onClose={onClose} title={t('hotel.switch')}>
      <HotelPickerList onPicked={onClose} />
    </Sheet>
  );
}
