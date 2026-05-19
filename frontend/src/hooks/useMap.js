import { useState, useCallback } from 'react';
import { getMapOpportunities } from '../services/api';

export function useMap(userId) {
  const [markers, setMarkers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [counts, setCounts] = useState({});
  const [categories, setCategories] = useState([]);
  const [activeCategories, setActiveCategories] = useState(new Set(['job', 'scheme', 'college', 'skill_center']));

  const loadMarkers = useCallback(async (cats = null) => {
    setLoading(true);
    try {
      const catStr = cats ? Array.from(cats).join(',') : Array.from(activeCategories).join(',');
      const data = await getMapOpportunities(catStr, null, null, 5000, userId || '');
      setMarkers(data.markers || []);
      setCounts(data.counts || {});
      setCategories(data.categories || []);
    } catch (err) {
      console.error('Map load error:', err);
    } finally {
      setLoading(false);
    }
  }, [userId, activeCategories]);

  const toggleCategory = useCallback((catId) => {
    setActiveCategories(prev => {
      const next = new Set(prev);
      if (next.has(catId)) {
        next.delete(catId);
      } else {
        next.add(catId);
      }
      return next;
    });
  }, []);

  const filteredMarkers = markers.filter(m => activeCategories.has(m.type));

  return {
    markers: filteredMarkers,
    allMarkers: markers,
    loading,
    counts,
    categories,
    activeCategories,
    loadMarkers,
    toggleCategory,
  };
}
