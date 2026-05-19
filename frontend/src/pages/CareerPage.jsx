import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Compass, Briefcase, GraduationCap, Lightbulb, Target, ArrowRight, Sparkles, Loader2, Zap, ExternalLink } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useScrollReveal } from '../hooks/useAnimations';
import { getCareerRecommendations, getResumeResults } from '../services/api';
import SkillGapChart from '../components/SkillGapChart';
import MissedJobAlert from '../components/MissedJobAlert';
import { Link } from 'react-router-dom';

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal(0.1);
  return (
    <div ref={ref}
      className={`transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'} ${className}`}
      style={{ transitionDelay: `${delay}ms`, transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>{children}</div>
  );
}

function RecommendationCard({ rec, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 + index * 0.08, duration: 0.5 }}
      className="glass-card p-6 rounded-2xl card-hover group relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary-400/[0.02] to-accent-emerald/[0.01] opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

      <div className="relative">
        {/* Combined Score */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-primary-400/10 text-primary-400">
              {Math.round(rec.combined_score * 100)}% match
            </span>
          </div>
        </div>

        {/* Job + Scheme Pair */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Briefcase className="w-3 h-3 text-accent-cyan" />
              <span className="text-[10px] uppercase tracking-wider text-grey-600">Job</span>
            </div>
            <p className="text-sm font-medium text-white leading-tight">{rec.job_title}</p>
            {rec.job_company && <p className="text-xs text-grey-500 mt-0.5">{rec.job_company}</p>}
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <div className="flex items-center gap-1.5 mb-1.5">
              <GraduationCap className="w-3 h-3 text-accent-emerald" />
              <span className="text-[10px] uppercase tracking-wider text-grey-600">Scheme</span>
            </div>
            <p className="text-sm font-medium text-white leading-tight">{rec.scheme_name}</p>
          </div>
        </div>

        {/* Reason */}
        <div className="p-3 rounded-xl bg-gradient-to-r from-primary-400/[0.04] to-accent-emerald/[0.03] border border-white/[0.04] mb-4">
          <div className="flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-accent-amber flex-shrink-0 mt-0.5" />
            <p className="text-xs text-grey-400 leading-relaxed">{rec.reason}</p>
          </div>
        </div>

        {/* Action Items */}
        {rec.action_items?.length > 0 && (
          <div className="space-y-1.5 mb-4">
            {rec.action_items.slice(0, 3).map((item, i) => (
              <div key={i} className="flex items-start gap-2">
                <ArrowRight className="w-3 h-3 text-primary-400 flex-shrink-0 mt-1" />
                <span className="text-xs text-grey-500">{item}</span>
              </div>
            ))}
          </div>
        )}

        {/* Apply Button */}
        {rec.job_apply_link && (
          <a
            href={rec.job_apply_link}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full btn-primary text-xs !py-2.5 flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Apply for {rec.job_title}
          </a>
        )}
      </div>
    </motion.div>
  );
}

export default function CareerPage() {
  const { user } = useAuth();
  const userId = user?.id;
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasResume, setHasResume] = useState(false);
  const [goal, setGoal] = useState('');

  const goals = [
    { id: 'job', label: 'Find a Job', icon: Briefcase, color: 'from-primary-500 to-accent-cyan' },
    { id: 'education', label: 'Study Further', icon: GraduationCap, color: 'from-accent-violet to-purple-500' },
    { id: 'business', label: 'Start Business', icon: Lightbulb, color: 'from-accent-amber to-orange-500' },
    { id: 'career', label: 'Career Growth', icon: Target, color: 'from-accent-emerald to-green-500' },
  ];

  // Check if user has resume
  useEffect(() => {
    const checkResume = async () => {
      if (!userId) return;
      try {
        await getResumeResults(userId);
        setHasResume(true);
      } catch {
        setHasResume(false);
      }
    };
    checkResume();
  }, [userId]);

  const loadRecommendations = useCallback(async (selectedGoal = '') => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getCareerRecommendations(userId, [], '', selectedGoal);
      setRecommendations(data);
    } catch (err) {
      console.error('Career recommendation error:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const handleGoalSelect = (g) => {
    setGoal(g);
    loadRecommendations(g);
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <RevealSection className="text-center mb-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-sm text-accent-emerald mb-4"
          >
            <Compass className="w-4 h-4" />
            <span className="tracking-wide">AI Career Intelligence</span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0)' }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-4xl sm:text-5xl font-bold tracking-tight mb-4"
          >
            <span className="text-white">Your Career </span>
            <span className="gradient-text">Roadmap</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-grey-500 text-lg max-w-xl mx-auto"
          >
            AI-powered career guidance combining job opportunities, government schemes, and skill gap analysis.
          </motion.p>
        </RevealSection>

        {/* Resume Check */}
        {!hasResume && (
          <RevealSection delay={100} className="mb-8">
            <div className="glass-card p-6 rounded-2xl flex flex-col sm:flex-row items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-amber/20 to-orange-500/10 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-6 h-6 text-accent-amber" />
              </div>
              <div className="flex-1 text-center sm:text-left">
                <p className="text-sm font-medium text-white">Upload your resume for personalized recommendations</p>
                <p className="text-xs text-grey-500 mt-0.5">Get better career matches by analyzing your skills first</p>
              </div>
              <Link to="/resume" className="btn-primary text-sm !px-6 flex items-center gap-2">
                Upload Resume <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </RevealSection>
        )}

        {/* Goal Selector */}
        <RevealSection delay={200} className="mb-8">
          <p className="text-sm text-grey-400 mb-4 text-center">What's your goal?</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {goals.map((g, i) => (
              <motion.button
                key={g.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.08 }}
                onClick={() => handleGoalSelect(g.id)}
                className={`p-5 rounded-2xl transition-all duration-300 group ${
                  goal === g.id
                    ? 'glass-card border-primary-400/30'
                    : 'glass-card hover:border-white/[0.1]'
                }`}
              >
                <div className={`w-12 h-12 mx-auto rounded-xl bg-gradient-to-br ${g.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300 ${goal === g.id ? 'shadow-lg' : 'opacity-70'}`}>
                  <g.icon className="w-5 h-5 text-white" />
                </div>
                <p className={`text-sm font-medium ${goal === g.id ? 'text-white' : 'text-grey-400'}`}>{g.label}</p>
              </motion.button>
            ))}
          </div>
        </RevealSection>

        {/* Loading */}
        {loading && (
          <div className="text-center py-16">
            <Loader2 className="w-10 h-10 text-primary-400 animate-spin mx-auto mb-4" />
            <p className="text-sm text-grey-500">AI is analyzing career opportunities...</p>
          </div>
        )}

        {/* Recommendations */}
        {recommendations && !loading && (
          <div className="space-y-8">
            {/* Career Summary */}
            {recommendations.career_summary && (
              <RevealSection>
                <div className="glass-card p-6 rounded-2xl">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400/15 to-accent-cyan/10 flex items-center justify-center flex-shrink-0">
                      <Compass className="w-5 h-5 text-primary-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white mb-1">Career Summary</h3>
                      <p className="text-sm text-grey-400 leading-relaxed">{recommendations.career_summary}</p>
                    </div>
                  </div>
                </div>
              </RevealSection>
            )}

            {/* Missed Job Alerts */}
            {recommendations.missed_jobs?.length > 0 && (
              <RevealSection delay={100}>
                <MissedJobAlert missedJobs={recommendations.missed_jobs} />
              </RevealSection>
            )}

            {/* Combined Recommendations */}
            {recommendations.combined_recommendations?.length > 0 && (
              <RevealSection delay={200}>
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-primary-400" /> Job + Scheme Recommendations
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {recommendations.combined_recommendations.map((rec, i) => (
                    <RecommendationCard key={i} rec={rec} index={i} />
                  ))}
                </div>
              </RevealSection>
            )}

            {/* Skill Gap */}
            {recommendations.skill_gap && (
              <RevealSection delay={300}>
                <SkillGapChart skillGap={recommendations.skill_gap} />
              </RevealSection>
            )}
          </div>
        )}

        {/* No goal selected state */}
        {!goal && !loading && (
          <RevealSection delay={300}>
            <div className="text-center py-12">
              <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-accent-emerald/10 to-green-500/5 flex items-center justify-center">
                <Compass className="w-10 h-10 text-grey-600" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Select your goal to get started</h3>
              <p className="text-grey-500 text-sm max-w-md mx-auto">
                Choose a career goal above to receive AI-powered recommendations combining jobs and government schemes.
              </p>
            </div>
          </RevealSection>
        )}
      </div>
    </div>
  );
}
