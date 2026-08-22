import { useEffect, useState } from 'react';
import { formatCountdown, formatMatchTime, remainingMs } from '../utils/matchFormat';

export function useCountdown(iso: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [iso]);

  const remaining = remainingMs(iso, now);
  const started = remaining != null && remaining <= 0;

  return {
    display: remaining == null ? '--:--:--' : formatCountdown(remaining),
    started,
    clock: formatMatchTime(iso),
  };
}
