import { useCallback, useEffect, useState } from 'react';
import { getShare } from '../services/api.js';

export function useTick(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

// Polls the share every 10s. Countdowns use server-provided remainingSeconds plus local elapsed time,
// so a wrong clock on the phone or laptop cannot show a wrong countdown.
export function useShare(shareId) {
  const [state, setState] = useState({ share: null, fetchedAt: 0, error: null });
  const reload = useCallback(async () => {
    try {
      const share = await getShare(shareId);
      setState({ share, fetchedAt: Date.now(), error: null });
    } catch (e) {
      setState((s) => ({ ...s, error: e.code === 'not_found' ? 'not_found' : s.share ? null : 'network' }));
    }
  }, [shareId]);
  useEffect(() => {
    reload();
    const t = setInterval(reload, 10000);
    return () => clearInterval(t);
  }, [reload]);
  return { ...state, reload };
}