import { useState, useEffect, useCallback } from 'react';
import { getDashboard, saveScheme, removeSavedScheme, submitFeedback } from '../services/api';

export function useDashboard(userId) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const result = await getDashboard(userId);
      setData(result);
    } catch (err) {
      console.error('Dashboard fetch failed:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { refresh(); }, [refresh]);

  const save = useCallback(async (schemeId, schemeName) => {
    if (!userId) return;
    await saveScheme(userId, schemeId, schemeName);
    refresh();
  }, [userId, refresh]);

  const remove = useCallback(async (schemeId) => {
    if (!userId) return;
    await removeSavedScheme(userId, schemeId);
    refresh();
  }, [userId, refresh]);

  const feedback = useCallback(async (rating, comment, schemeId = null) => {
    if (!userId) return;
    await submitFeedback(userId, rating, comment, schemeId);
  }, [userId]);

  return { data, loading, refresh, save, remove, feedback };
}
