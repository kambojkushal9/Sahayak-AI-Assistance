import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, CheckCircle2, X, Sparkles, Loader2 } from 'lucide-react';

export default function ResumeUpload({ onUpload, uploading = false, progress = 0, error = null }) {
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('');
  const [uploadComplete, setUploadComplete] = useState(false);
  const fileInputRef = useRef(null);

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  const handleFile = useCallback((file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('Please upload a PDF file');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('File too large. Maximum 10MB.');
      return;
    }
    setFileName(file.name);
    setFileSize(formatSize(file.size));
    setUploadComplete(false);
    onUpload?.(file);
  }, [onUpload]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  }, [handleFile]);

  const handleDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = () => setDragOver(false);

  const handleClick = () => fileInputRef.current?.click();
  const handleChange = (e) => handleFile(e.target.files[0]);

  // Mark complete when progress hits 100
  if (progress >= 100 && !uploadComplete && !uploading) {
    setTimeout(() => setUploadComplete(true), 500);
  }

  return (
    <div className="w-full">
      <input ref={fileInputRef} type="file" accept=".pdf" onChange={handleChange} className="hidden" />

      <motion.div
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className={`relative overflow-hidden rounded-2xl cursor-pointer transition-all duration-500 ${
          dragOver
            ? 'border-2 border-dashed border-primary-400 bg-primary-400/[0.05]'
            : uploading
              ? 'border border-primary-400/30 bg-primary-400/[0.03]'
              : uploadComplete
                ? 'border border-accent-emerald/30 bg-accent-emerald/[0.03]'
                : error
                  ? 'border border-accent-rose/30 bg-accent-rose/[0.03]'
                  : 'border-2 border-dashed border-white/[0.08] hover:border-primary-400/40 bg-white/[0.01] hover:bg-primary-400/[0.02]'
        }`}
      >
        {/* Animated border gradient */}
        {(dragOver || uploading) && (
          <div className="absolute inset-0 rounded-2xl overflow-hidden">
            <div className="absolute inset-[-2px] bg-gradient-to-r from-primary-500 via-accent-cyan to-primary-500 opacity-20 animate-gradient-shift" style={{ backgroundSize: '200% 100%' }} />
          </div>
        )}

        <div className="relative p-10 flex flex-col items-center gap-4">
          <AnimatePresence mode="wait">
            {uploading ? (
              <motion.div key="uploading" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500/20 to-accent-cyan/10 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
              </motion.div>
            ) : uploadComplete ? (
              <motion.div key="complete" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', bounce: 0.5 }}
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent-emerald/20 to-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-accent-emerald" />
              </motion.div>
            ) : error ? (
              <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent-rose/20 to-pink-500/10 flex items-center justify-center">
                <X className="w-8 h-8 text-accent-rose" />
              </motion.div>
            ) : (
              <motion.div key="idle" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-400/15 to-accent-cyan/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Upload className="w-8 h-8 text-primary-400" />
              </motion.div>
            )}
          </AnimatePresence>

          {uploading ? (
            <div className="text-center">
              <p className="text-sm font-medium text-white mb-1">Analyzing your resume...</p>
              <p className="text-xs text-grey-500">AI is extracting skills and generating insights</p>
              {/* Progress bar */}
              <div className="mt-4 w-64 h-1.5 bg-white/[0.06] rounded-full overflow-hidden mx-auto">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary-500 to-accent-cyan rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ width: `${Math.min(progress, 100)}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <p className="text-xs text-grey-600 mt-2 font-mono">{Math.round(progress)}%</p>
            </div>
          ) : uploadComplete ? (
            <div className="text-center">
              <p className="text-sm font-medium text-accent-emerald mb-1">Analysis Complete!</p>
              <p className="text-xs text-grey-500">{fileName} • {fileSize}</p>
              <p className="text-xs text-grey-600 mt-1">Click to upload a different resume</p>
            </div>
          ) : error ? (
            <div className="text-center">
              <p className="text-sm font-medium text-accent-rose mb-1">Upload Failed</p>
              <p className="text-xs text-grey-500">{error}</p>
              <p className="text-xs text-grey-600 mt-1">Click to try again</p>
            </div>
          ) : (
            <div className="text-center">
              <p className="text-sm font-medium text-white mb-1">
                {dragOver ? 'Drop your resume here' : 'Upload Your Resume'}
              </p>
              <p className="text-xs text-grey-500">
                Drag & drop a PDF file or <span className="text-primary-400">click to browse</span>
              </p>
              <div className="flex items-center gap-2 mt-3 text-[10px] text-grey-600">
                <FileText className="w-3 h-3" />
                <span>PDF only • Max 10MB</span>
                <Sparkles className="w-3 h-3 ml-2" />
                <span>AI-powered analysis</span>
              </div>
            </div>
          )}

          {/* File name display when file is selected but not yet complete */}
          {fileName && !uploadComplete && !uploading && !error && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
              <FileText className="w-3.5 h-3.5 text-primary-400" />
              <span className="text-xs text-grey-400">{fileName}</span>
              <span className="text-[10px] text-grey-600">({fileSize})</span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
