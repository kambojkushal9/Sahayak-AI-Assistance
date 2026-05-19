import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, Brain, Sparkles, Award, TrendingUp, Target, Briefcase, Lightbulb } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useResume } from '../hooks/useResume';
import { useScrollReveal } from '../hooks/useAnimations';
import ResumeUpload from '../components/ResumeUpload';
import { Link } from 'react-router-dom';

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal(0.1);
  return (
    <div ref={ref}
      className={`transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'} ${className}`}
      style={{ transitionDelay: `${delay}ms`, transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>{children}</div>
  );
}

function ScoreGauge({ score }) {
  const percent = Math.round(score * 100);
  const color = percent >= 70 ? '#30d158' : percent >= 40 ? '#ffd60a' : '#ff453a';
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score);

  return (
    <div className="relative w-36 h-36 mx-auto">
      <svg width="144" height="144" className="-rotate-90">
        <circle cx="72" cy="72" r={radius} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="8" />
        <motion.circle
          cx="72" cy="72" r={radius} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-3xl font-bold text-white font-mono"
        >
          {percent}
        </motion.span>
        <span className="text-[10px] text-grey-500 mt-0.5">Resume Score</span>
      </div>
    </div>
  );
}

function SkillChip({ skill, index, type = 'detected' }) {
  const colors = {
    detected: 'bg-accent-emerald/10 border-accent-emerald/15 text-accent-emerald',
    missing: 'bg-accent-amber/10 border-accent-amber/15 text-accent-amber',
    strength: 'bg-primary-400/10 border-primary-400/15 text-primary-400',
  };
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.3 + index * 0.04, duration: 0.3 }}
      className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${colors[type]}`}
    >
      {skill}
    </motion.span>
  );
}

export default function ResumePage() {
  const { user } = useAuth();
  const userId = user?.id;
  const { analysis, uploading, loading, error, uploadProgress, upload, loadCached } = useResume(userId);

  useEffect(() => { loadCached(); }, [loadCached]);

  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <RevealSection className="text-center mb-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-sm text-accent-violet mb-4"
          >
            <Brain className="w-4 h-4" />
            <span className="tracking-wide">AI Resume Intelligence</span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0)' }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-4xl sm:text-5xl font-bold tracking-tight mb-4"
          >
            <span className="text-white">Analyze Your </span>
            <span className="gradient-text">Resume</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-grey-500 text-lg max-w-xl mx-auto"
          >
            Upload your resume for AI-powered analysis. Discover your strengths, skill gaps, and personalized career recommendations.
          </motion.p>
        </RevealSection>

        {/* Upload Area */}
        <RevealSection delay={100} className="mb-10">
          <ResumeUpload
            onUpload={upload}
            uploading={uploading}
            progress={uploadProgress}
            error={error}
          />
        </RevealSection>

        {/* Analysis Results */}
        {analysis && (
          <div className="space-y-6">
            {/* Score + Summary Row */}
            <RevealSection delay={200}>
              <div className="grid md:grid-cols-3 gap-6">
                {/* Score */}
                <div className="glass-card p-6 rounded-2xl flex flex-col items-center justify-center">
                  <ScoreGauge score={analysis.resume_score || 0} />
                  <p className="text-xs text-grey-500 mt-3">
                    {analysis.resume_score >= 0.7 ? 'Excellent resume!' :
                     analysis.resume_score >= 0.4 ? 'Good, room for improvement' :
                     'Needs significant improvement'}
                  </p>
                </div>

                {/* Quick Stats */}
                <div className="md:col-span-2 glass-card p-6 rounded-2xl">
                  <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary-400" /> Analysis Summary
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] text-center">
                      <p className="text-2xl font-bold text-primary-400 font-mono">{analysis.skills_detected?.length || 0}</p>
                      <p className="text-xs text-grey-500 mt-0.5">Skills Found</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] text-center">
                      <p className="text-2xl font-bold text-accent-amber font-mono">{analysis.missing_skills?.length || 0}</p>
                      <p className="text-xs text-grey-500 mt-0.5">Skills to Add</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] text-center">
                      <p className="text-2xl font-bold text-accent-emerald font-mono">{analysis.job_roles_suggested?.length || 0}</p>
                      <p className="text-xs text-grey-500 mt-0.5">Roles Suggested</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] text-center">
                      <p className="text-lg font-bold text-accent-cyan truncate">{analysis.domain || 'General'}</p>
                      <p className="text-xs text-grey-500 mt-0.5">Domain</p>
                    </div>
                  </div>
                  {analysis.experience_summary && (
                    <div className="mt-4 p-3 rounded-xl bg-white/[0.01] border border-white/[0.04]">
                      <p className="text-xs text-grey-400 leading-relaxed">{analysis.experience_summary}</p>
                    </div>
                  )}
                </div>
              </div>
            </RevealSection>

            {/* Detected Skills */}
            {analysis.skills_detected?.length > 0 && (
              <RevealSection delay={300}>
                <div className="glass-card p-6 rounded-2xl">
                  <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Award className="w-4 h-4 text-accent-emerald" /> Detected Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {analysis.skills_detected.map((skill, i) => (
                      <SkillChip key={i} skill={skill} index={i} type="detected" />
                    ))}
                  </div>
                </div>
              </RevealSection>
            )}

            {/* Strength Areas */}
            {analysis.strength_areas?.length > 0 && (
              <RevealSection delay={350}>
                <div className="glass-card p-6 rounded-2xl">
                  <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary-400" /> Strength Areas
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {analysis.strength_areas.map((area, i) => (
                      <SkillChip key={i} skill={area} index={i} type="strength" />
                    ))}
                  </div>
                </div>
              </RevealSection>
            )}

            {/* Missing Skills */}
            {analysis.missing_skills?.length > 0 && (
              <RevealSection delay={400}>
                <div className="glass-card p-6 rounded-2xl">
                  <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Target className="w-4 h-4 text-accent-amber" /> Skills to Develop
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {analysis.missing_skills.map((skill, i) => (
                      <SkillChip key={i} skill={skill} index={i} type="missing" />
                    ))}
                  </div>
                </div>
              </RevealSection>
            )}

            {/* Suggested Roles */}
            {analysis.job_roles_suggested?.length > 0 && (
              <RevealSection delay={450}>
                <div className="glass-card p-6 rounded-2xl">
                  <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-accent-cyan" /> Suggested Job Roles
                  </h3>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {analysis.job_roles_suggested.map((role, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 + i * 0.08 }}
                        className="p-4 rounded-xl bg-white/[0.01] border border-white/[0.04] card-hover"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-cyan/15 to-primary-400/10 flex items-center justify-center">
                            <Briefcase className="w-4 h-4 text-accent-cyan" />
                          </div>
                          <span className="text-sm font-medium text-white">{role}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/[0.04] text-center">
                    <Link to="/jobs" className="btn-primary text-xs !px-6 !py-2.5 inline-flex items-center gap-2">
                      <Briefcase className="w-3.5 h-3.5" /> Search These Jobs
                    </Link>
                  </div>
                </div>
              </RevealSection>
            )}

            {/* Improvement Suggestions */}
            {analysis.improvement_suggestions?.length > 0 && (
              <RevealSection delay={500}>
                <div className="glass-card p-6 rounded-2xl">
                  <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-accent-amber" /> Improvement Suggestions
                  </h3>
                  <div className="space-y-3">
                    {analysis.improvement_suggestions.map((suggestion, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 + i * 0.1 }}
                        className="flex items-start gap-3 p-4 rounded-xl bg-white/[0.01] border border-white/[0.04]"
                      >
                        <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-gradient-to-br from-accent-amber/15 to-orange-500/10 flex items-center justify-center mt-0.5">
                          <span className="text-xs font-bold text-accent-amber">{i + 1}</span>
                        </div>
                        <p className="text-sm text-grey-400 leading-relaxed">{suggestion}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </RevealSection>
            )}
          </div>
        )}

        {/* No Analysis State */}
        {!analysis && !uploading && !loading && (
          <RevealSection delay={200}>
            <div className="text-center py-12">
              <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-accent-violet/10 to-purple-500/5 flex items-center justify-center">
                <FileText className="w-10 h-10 text-grey-600" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">No resume analyzed yet</h3>
              <p className="text-grey-500 text-sm max-w-md mx-auto">
                Upload your PDF resume above to get AI-powered insights about your skills, career fit, and improvement areas.
              </p>
            </div>
          </RevealSection>
        )}
      </div>
    </div>
  );
}
