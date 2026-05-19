import { motion } from 'framer-motion';
import { Building2, MapPin, Bookmark, BookmarkCheck, ExternalLink, TrendingUp, AlertCircle, Globe } from 'lucide-react';

function MatchScoreRing({ score, size = 48 }) {
  const radius = (size - 6) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score);
  const color = score >= 0.7 ? '#30d158' : score >= 0.4 ? '#ffd60a' : '#ff453a';

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
        <motion.circle
          cx={size/2} cy={size/2} r={radius} fill="none" stroke={color} strokeWidth="3"
          strokeLinecap="round" strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-bold text-white font-mono">{Math.round(score * 100)}%</span>
      </div>
    </div>
  );
}

export default function JobCard({ job, onSave, onUnsave, isSaved = false, index = 0 }) {
  const salaryText = job.salary_min && job.salary_max
    ? `₹${(job.salary_min / 100000).toFixed(1)}L — ₹${(job.salary_max / 100000).toFixed(1)}L`
    : job.salary_min ? `₹${(job.salary_min / 100000).toFixed(1)}L+` : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
      className="glass-card p-6 rounded-2xl card-hover group relative overflow-hidden"
    >
      {/* Subtle gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-400/[0.02] to-accent-cyan/[0.01] opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

      <div className="relative">
        {/* Header: Company + Match Score */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-white truncate group-hover:text-primary-300 transition-colors duration-300">
              {job.title}
            </h3>
            <div className="flex items-center gap-2 mt-1.5">
              {/* Company avatar */}
              <div className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0 text-[9px] font-bold text-white"
                style={{ background: `linear-gradient(135deg, hsl(${(job.company || '').charCodeAt(0) * 7 % 360}, 60%, 45%), hsl(${(job.company || '').charCodeAt(1) * 11 % 360}, 50%, 55%))` }}>
                {(job.company || '?')[0]}
              </div>
              <span className="text-sm text-grey-400 truncate">{job.company}</span>
              {job.source && job.source !== 'mock' && (
                <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/[0.04] text-[9px] text-grey-600 flex-shrink-0">
                  <Globe className="w-2.5 h-2.5" />{job.source}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <MapPin className="w-3.5 h-3.5 text-grey-600 flex-shrink-0" />
              <span className="text-xs text-grey-500 truncate">{job.location}</span>
            </div>
          </div>
          <MatchScoreRing score={job.match_score} />
        </div>

        {/* Salary Badge */}
        {salaryText && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-emerald/10 border border-accent-emerald/15 mb-3">
            <TrendingUp className="w-3 h-3 text-accent-emerald" />
            <span className="text-xs font-medium text-accent-emerald">{salaryText}/year</span>
          </div>
        )}

        {/* Matched Skills */}
        {job.matched_skills?.length > 0 && (
          <div className="mb-3">
            <p className="text-[10px] uppercase tracking-wider text-grey-600 mb-1.5">Matched Skills</p>
            <div className="flex flex-wrap gap-1.5">
              {job.matched_skills.slice(0, 5).map((skill, i) => (
                <span key={i} className="px-2 py-0.5 rounded-md bg-accent-emerald/10 border border-accent-emerald/15 text-[11px] text-accent-emerald font-medium">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Missing Skills */}
        {job.missing_skills?.length > 0 && (
          <div className="mb-4">
            <p className="text-[10px] uppercase tracking-wider text-grey-600 mb-1.5 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> Skills to Develop
            </p>
            <div className="flex flex-wrap gap-1.5">
              {job.missing_skills.slice(0, 4).map((skill, i) => (
                <span key={i} className="px-2 py-0.5 rounded-md bg-accent-amber/8 border border-accent-amber/15 text-[11px] text-accent-amber/80">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-white/[0.04]">
          <a
            href={job.apply_link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 btn-primary text-xs !py-2.5 flex items-center justify-center gap-2 group/btn"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Apply Now
          </a>
          <button
            onClick={() => isSaved ? onUnsave?.(job.job_id) : onSave?.(job)}
            className={`p-2.5 rounded-xl transition-all duration-300 ${
              isSaved
                ? 'bg-primary-500/15 text-primary-400 border border-primary-500/20'
                : 'bg-white/[0.03] text-grey-500 border border-white/[0.06] hover:text-primary-400 hover:border-primary-400/30'
            }`}
            title={isSaved ? 'Unsave' : 'Save Job'}
          >
            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>
        </div>

        {/* Category Badge */}
        {job.category && (
          <div className="absolute top-0 right-0 mt-[-1px] mr-[-1px]">
            <span className="px-2.5 py-1 rounded-bl-xl rounded-tr-2xl bg-white/[0.04] text-[10px] text-grey-500 font-medium">
              {job.category}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
