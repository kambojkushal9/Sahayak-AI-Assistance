import { useState, useCallback } from 'react';
import { uploadResume, getResumeResults } from '../services/api';

export function useResume(userId = null) {
  const [analysis, setAnalysis] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const upload = useCallback(async (file) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    setUploadProgress(0);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) { clearInterval(progressInterval); return 90; }
        return prev + Math.random() * 15;
      });
    }, 300);

    try {
      const data = await uploadResume(file, userId || '');
      setAnalysis(data.analysis);
      setUploadProgress(100);
      return data.analysis;
    } catch (err) {
      setError(err.message || 'Upload failed');
      return null;
    } finally {
      clearInterval(progressInterval);
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 2000);
    }
  }, [userId]);

  const loadCached = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getResumeResults(userId);
      setAnalysis(data);
    } catch {
      // No cached results — that's okay
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const clearAnalysis = useCallback(() => {
    setAnalysis(null);
    setError(null);
  }, []);

  return {
    analysis, uploading, loading, error, uploadProgress,
    upload, loadCached, clearAnalysis,
  };
}
