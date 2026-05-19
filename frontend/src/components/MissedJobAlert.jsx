import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Briefcase, ExternalLink, ChevronRight } from 'lucide-react';
import { useState } from 'react';

export default function MissedJobAlert({ missedJobs = [] }) {
  const [expanded, setExpanded] = useState(false);

  if (!missedJobs || missedJobs.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="glass-card rounded-2xl overflow-hidden"
    >
      {/* Alert Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-5 flex items-center gap-4 hover:bg-white/[0.02] transition-colors"
      >
        <div className="w-10 h-10 rounded-xl bg-accent-amber/15 flex items-center justify-center flex-shrink-0 animate-pulse-soft">
          <AlertTriangle className="w-5 h-5 text-accent-amber" />
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-semibold text-accent-amber">
            You are missing {missedJobs.length} job{missedJobs.length > 1 ? 's' : ''} you qualify for
          </p>
          <p className="text-xs text-grey-500 mt-0.5">Click to see opportunities you might be missing</p>
        </div>
        <ChevronRight className={`w-4 h-4 text-grey-500 transition-transform duration-300 ${expanded ? 'rotate-90' : ''}`} />
      </button>

      {/* Expandable Job List */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="border-t border-white/[0.04]"
          >
            <div className="p-4 space-y-2">
              {missedJobs.map((job, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.01] border border-white/[0.04] hover:border-primary-400/20 transition-all group"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-400/15 to-accent-cyan/10 flex items-center justify-center flex-shrink-0">
                      <Briefcase className="w-4 h-4 text-primary-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{job.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-grey-500">{job.company}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-accent-emerald/10 text-accent-emerald font-medium">
                          {Math.round(job.match_score * 100)}% match
                        </span>
                      </div>
                    </div>
                  </div>
                  {job.apply_link && (
                    <a
                      href={job.apply_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="p-2 rounded-lg text-grey-500 hover:text-primary-400 hover:bg-primary-400/10 transition-all"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
