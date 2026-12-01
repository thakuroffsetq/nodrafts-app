import { useCallback, useState } from 'react';

/** Counter that drives an icon's `play` prop: call `bump()` on tap to replay the icon motion. */
export function usePlay(): [number, () => void] {
  const [n, setN] = useState(0);
  const bump = useCallback(() => setN((x) => x + 1), []);
  return [n, bump];
}
