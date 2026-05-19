import { useState, useCallback, useEffect, useRef } from 'react';
import { searchJobs, getRecommendedJobs, saveJob, removeSavedJob, getSavedJobs } from '../services/api';

export function useJobs(userId = null) {
  const [jobs, setJobs] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [queryUsed, setQueryUsed] = useState('');
  const debounceRef = useRef(null);

  const search = useCallback(async (query = '', skills = '', location = '', pg = 1) => {
    setLoading(true);
    try {
      const data = await searchJobs(query, skills, location, pg, 10);
      setJobs(data.jobs || []);
      setTotal(data.total || 0);
      setPage(data.page || 1);
      setQueryUsed(data.query_used || '');
    } catch (err) {
      console.error('Job search error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const debouncedSearch = useCallback((query, skills, location) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      search(query, skills, location, 1);
    }, 400);
  }, [search]);

  const loadRecommended = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getRecommendedJobs(userId);
      setJobs(data.jobs || []);
      setTotal(data.total || 0);
      setQueryUsed('Recommended for you');
    } catch (err) {
      console.error('Recommended jobs error:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const loadSaved = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await getSavedJobs(userId);
      setSavedJobs(data.saved_jobs || []);
    } catch (err) {
      console.error('Saved jobs error:', err);
    }
  }, [userId]);

  const save = useCallback(async (job) => {
    if (!userId) return;
    try {
      await saveJob(userId, job.job_id, job.title, job.company, job.apply_link);
      setSavedJobs(prev => [...prev, { job_id: job.job_id, title: job.title, company: job.company, apply_link: job.apply_link }]);
    } catch (err) {
      console.error('Save job error:', err);
    }
  }, [userId]);

  const unsave = useCallback(async (jobId) => {
    if (!userId) return;
    try {
      await removeSavedJob(userId, jobId);
      setSavedJobs(prev => prev.filter(j => j.job_id !== jobId));
    } catch (err) {
      console.error('Unsave job error:', err);
    }
  }, [userId]);

  const isJobSaved = useCallback((jobId) => {
    return savedJobs.some(j => j.job_id === jobId);
  }, [savedJobs]);

  useEffect(() => { loadSaved(); }, [loadSaved]);

  return {
    jobs, savedJobs, loading, total, page, queryUsed,
    search, debouncedSearch, loadRecommended, loadSaved,
    save, unsave, isJobSaved, setPage,
  };
}
