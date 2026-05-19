import { motion } from 'framer-motion';
import { Target, TrendingUp, BookOpen, Clock } from 'lucide-react';

function SkillBar({ skill, have, need, index }) {
  const percentage = have ? 100 : 0;
  const color = have ? 'from-accent-emerald to-green-400' : 'from-accent-amber to-orange-400';

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="flex items-center gap-3"
    >
      <span className="text-xs text-grey-400 w-28 truncate text-right">{skill}</span>
      <div className="flex-1 h-2 bg-white/[0.04] rounded-full overflow-hidden">
        <motion.div
          className={`h-full bg-gradient-to-r ${color} rounded-full`}
          initial={{ width: '0%' }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, delay: 0.3 + index * 0.05 }}
        />
      </div>
      <span className={`text-[10px] font-medium w-12 ${have ? 'text-accent-emerald' : 'text-accent-amber'}`}>
        {have ? '✓ Have' : '✗ Need'}
      </span>
    </motion.div>
  );
}

export default function SkillGapChart({ skillGap }) {
  if (!skillGap) return null;

  const { user_skills = [], missing_skills = [], overlap_skills = [], gap_percentage = 0, learning_roadmap = [], priority_skills = [] } = skillGap;
  const fillPercent = 100 - gap_percentage;

  // Combine skills for the bar chart
  const allSkills = [
    ...overlap_skills.map(s => ({ skill: s, have: true })),
    ...(missing_skills || []).map(s => ({
      skill: typeof s === 'string' ? s : s.skill || '',
      have: false,
      importance: typeof s === 'string' ? 'medium' : s.importance || 'medium',
      resource: typeof s === 'string' ? '' : s.learning_resource || '',
      time: typeof s === 'string' ? '' : s.estimated_time || '',
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Gap Overview */}
      <div className="glass-card p-6 rounded-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400/15 to-accent-cyan/10 flex items-center justify-center">
            <Target className="w-5 h-5 text-primary-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Skill Gap Analysis</h3>
            <p className="text-xs text-grey-500">{user_skills.length} skills detected • {missing_skills.length} to develop</p>
          </div>
        </div>

        {/* Circular progress */}
        <div className="flex items-center justify-center py-4">
          <div className="relative w-32 h-32">
            <svg width="128" height="128" className="-rotate-90">
              <circle cx="64" cy="64" r="56" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="8" />
              <motion.circle
                cx="64" cy="64" r="56" fill="none"
                stroke="url(#gradient)" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 56}
                initial={{ strokeDashoffset: 2 * Math.PI * 56 }}
                animate={{ strokeDashoffset: 2 * Math.PI * 56 * (1 - fillPercent / 100) }}
                transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2997ff" />
                  <stop offset="100%" stopColor="#30d158" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-white font-mono">{Math.round(fillPercent)}%</span>
              <span className="text-[10px] text-grey-500">Match</span>
            </div>
          </div>
        </div>
      </div>

      {/* Skill Bars */}
      {allSkills.length > 0 && (
        <div className="glass-card p-6 rounded-2xl">
          <h4 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-accent-cyan" /> Skills Overview
          </h4>
          <div className="space-y-3">
            {allSkills.slice(0, 12).map((s, i) => (
              <SkillBar key={i} skill={s.skill} have={s.have} need={!s.have} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* Priority Skills */}
      {priority_skills.length > 0 && (
        <div className="glass-card p-6 rounded-2xl">
          <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Target className="w-4 h-4 text-accent-amber" /> Priority Skills to Learn
          </h4>
          <div className="flex flex-wrap gap-2">
            {priority_skills.map((skill, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1 }}
                className="px-3 py-1.5 rounded-lg bg-accent-amber/10 border border-accent-amber/15 text-xs text-accent-amber font-medium"
              >
                {skill}
              </motion.span>
            ))}
          </div>
        </div>
      )}

      {/* Learning Roadmap */}
      {learning_roadmap.length > 0 && (
        <div className="glass-card p-6 rounded-2xl">
          <h4 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-accent-emerald" /> Learning Roadmap
          </h4>
          <div className="space-y-3">
            {learning_roadmap.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="flex items-start gap-3"
              >
                <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-gradient-to-br from-accent-emerald/20 to-green-500/10 flex items-center justify-center mt-0.5">
                  <span className="text-xs font-bold text-accent-emerald">{i + 1}</span>
                </div>
                <p className="text-sm text-grey-400 leading-relaxed">{step}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Missing Skills Detail */}
      {missing_skills.length > 0 && missing_skills[0]?.learning_resource && (
        <div className="glass-card p-6 rounded-2xl">
          <h4 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-accent-violet" /> Detailed Skill Plan
          </h4>
          <div className="space-y-2">
            {missing_skills.filter(s => typeof s !== 'string').slice(0, 6).map((s, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-white/[0.04]">
                <div className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full ${s.importance === 'high' ? 'bg-accent-rose' : s.importance === 'medium' ? 'bg-accent-amber' : 'bg-grey-500'}`} />
                  <span className="text-sm text-white">{s.skill}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-grey-500">
                  {s.estimated_time && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{s.estimated_time}</span>}
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                    s.importance === 'high' ? 'bg-accent-rose/10 text-accent-rose' :
                    s.importance === 'medium' ? 'bg-accent-amber/10 text-accent-amber' :
                    'bg-grey-700/50 text-grey-400'
                  }`}>{s.importance}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
