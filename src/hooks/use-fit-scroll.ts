import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/**
 * Turns scrolling off when everything already fits on screen — no pointless rubber-banding
 * or dragging an empty page around. Spread the result onto a ScrollView / FlatList / SectionList.
 *
 * `keepBounce`: still let the page be pulled (iOS bounce) so pull-to-refresh keeps working,
 * while the content itself doesn't move beyond the pull.
 */
export function useFitScroll({ keepBounce = false }: { keepBounce?: boolean } = {}) {
  const [viewH, setViewH] = useState(0);
  const [contentH, setContentH] = useState(0);
  const fits = viewH > 0 && contentH > 0 && contentH <= viewH + 1;
  const overflows = viewH > 0 && contentH > viewH + 1;
  return {
    fits,
    overflows,
    props: {
      scrollEnabled: !fits || keepBounce,
      alwaysBounceVertical: !fits || keepBounce,
      bounces: !fits || keepBounce,
      overScrollMode: fits && !keepBounce ? ('never' as const) : ('auto' as const),
      onLayout: (e: LayoutChangeEvent) => setViewH(Math.round(e.nativeEvent.layout.height)),
      onContentSizeChange: (_w: number, h: number) => setContentH(Math.round(h)),
    },
  };
}
