import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Bookmark, Clock, Star, Trash2, Sparkles, MessageSquare,
  ArrowRight, Mail, Briefcase, FileText, Brain, Target, MapPin, AlertTriangle,
  TrendingUp, Compass, ExternalLink,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useScrollReveal } from '../hooks/useAnimations';
import { getEnhancedDashboard, getUserChatSessions, removeSavedScheme, removeSavedJob, submitFeedback } from '../services/api';

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal(0.1);
  return (
    <div ref={ref}
      className={`transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'} ${className}`}
      style={{ transitionDelay: `${delay}ms`, transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>{children}</div>
  );
}

function ScoreMini({ score, label, color }) {
  const percent = Math.round(score);
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-16 h-16">
        <svg width="64" height="64" className="-rotate-90">
          <circle cx="32" cy="32" r={radius} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="4" />
          <motion.circle
            cx="32" cy="32" r={radius} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold font-mono text-white">{percent}</span>
        </div>
      </div>
      <span className="text-[10px] text-grey-500 mt-1">{label}</span>
    </div>
  );
}

function QuickAction({ icon: Icon, label, to, color, delay: d }) {
  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d }}>
      <Link to={to} className="glass-card p-4 rounded-2xl flex flex-col items-center gap-3 card-hover group text-center">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <span className="text-xs font-medium text-grey-400 group-hover:text-white transition-colors">{label}</span>
      </Link>
    </motion.div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const userId = user?.id;
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chatSessions, setChatSessions] = useState([]);
  const [chatLoading, setChatLoading] = useState(true);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      try {
        const [dashData, chatData] = await Promise.allSettled([
          getEnhancedDashboard(userId),
          getUserChatSessions(userId),
        ]);
        if (dashData.status === 'fulfilled') setData(dashData.value);
        if (chatData.status === 'fulfilled') setChatSessions(chatData.value.sessions || []);
      } catch (err) {
        console.error('Dashboard load error:', err);
      } finally {
        setLoading(false);
        setChatLoading(false);
      }
    };
    load();
  }, [userId]);

  const handleRemoveScheme = async (schemeId) => {
    try {
      await removeSavedScheme(userId, schemeId);
      setData(prev => ({ ...prev, saved_schemes: prev.saved_schemes.filter(s => s.scheme_id !== schemeId) }));
    } catch {}
  };

  const handleRemoveJob = async (jobId) => {
    try {
      await removeSavedJob(userId, jobId);
      setData(prev => ({ ...prev, saved_jobs: prev.saved_jobs.filter(j => j.job_id !== jobId) }));
    } catch {}
  };

  const handleFeedback = async () => {
    if (feedbackRating > 0) {
      await submitFeedback(userId, feedbackRating, feedbackComment);
      setFeedbackSent(true);
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const stats = data?.stats || {};
  const resumeAnalysis = data?.resume_analysis;

  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <RevealSection className="mb-8">
          <div className="glass-card p-8 rounded-2xl flex flex-col sm:flex-row items-center gap-6 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary-500/[0.04] to-accent-cyan/[0.02]" />
            <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-emerald flex items-center justify-center text-2xl font-bold text-white shadow-xl glow-blue">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="" className="w-full h-full rounded-2xl object-cover" />
              ) : user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'}
            </div>
            <div className="text-center sm:text-left flex-1 relative">
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-400/10 border border-primary-400/15 text-xs text-primary-400 mb-2">
                <Sparkles className="w-3 h-3" /> Welcome back
              </motion.div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-1 tracking-tight">{user?.name || 'User'}</h1>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm text-grey-500">
                <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />{user?.email}</span>
              </div>
            </div>
            <Link to="/chat" className="relative btn-primary text-sm !px-6 !py-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4" /> New Chat <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </RevealSection>

        {/* Quick Actions */}
        <RevealSection delay={50} className="mb-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <QuickAction icon={MessageSquare} label="AI Chat" to="/chat" color="from-primary-500 to-accent-cyan" delay={0.1} />
            <QuickAction icon={Briefcase} label="Find Jobs" to="/jobs" color="from-blue-500 to-indigo-500" delay={0.15} />
            <QuickAction icon={FileText} label="Resume" to="/resume" color="from-accent-violet to-purple-500" delay={0.2} />
            <QuickAction icon={Compass} label="Career" to="/career" color="from-accent-emerald to-green-500" delay={0.25} />
            <QuickAction icon={MapPin} label="Map" to="/map" color="from-accent-amber to-orange-500" delay={0.3} />
            <QuickAction icon={Target} label="Eligibility" to="/check" color="from-accent-rose to-pink-500" delay={0.35} />
          </div>
        </RevealSection>

        {/* Missed Opportunities Alert */}
        {stats.missed_opportunities > 0 && (
          <RevealSection delay={100} className="mb-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-5 rounded-2xl border-l-4 border-accent-amber flex items-center gap-4"
            >
              <div className="w-11 h-11 rounded-xl bg-accent-amber/15 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-accent-amber" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-white">You are missing {stats.missed_opportunities} opportunities near your profile!</p>
                <p className="text-xs text-grey-500 mt-0.5">Jobs and schemes you qualify for but haven't explored yet</p>
              </div>
              <Link to="/career" className="btn-primary text-xs !px-4 !py-2 flex items-center gap-1.5">
                View <ArrowRight className="w-3 h-3" />
              </Link>
            </motion.div>
          </RevealSection>
        )}

        {/* Stats Row */}
        <RevealSection delay={150} className="mb-8">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { val: chatSessions.length, label: 'Chats', icon: MessageSquare, color: 'text-primary-400' },
              { val: stats.saved_schemes || 0, label: 'Schemes', icon: Bookmark, color: 'text-accent-emerald' },
              { val: stats.saved_jobs || 0, label: 'Jobs', icon: Briefcase, color: 'text-accent-cyan' },
              { val: stats.skills_count || 0, label: 'Skills', icon: Brain, color: 'text-accent-violet' },
              { val: stats.resume_score || 0, label: 'Resume', icon: TrendingUp, color: 'text-accent-amber', suffix: '%' },
            ].map((s, i) => (
              <motion.div key={s.label}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                className="glass-card p-4 rounded-2xl text-center card-hover"
              >
                <s.icon className={`w-5 h-5 ${s.color} mx-auto mb-2 opacity-60`} />
                <p className={`text-2xl font-bold ${s.color} font-mono`}>{s.val}{s.suffix || ''}</p>
                <p className="text-[10px] text-grey-500 mt-0.5">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </RevealSection>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Resume Score + Skills Summary */}
            {resumeAnalysis && (
              <RevealSection delay={200}>
                <div className="glass-card p-6 rounded-2xl">
                  <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2 tracking-tight">
                    <Brain className="w-5 h-5 text-accent-violet" /> Resume Intelligence
                  </h2>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <ScoreMini score={stats.resume_score || 0} label="Score" color="#bf5af2" />
                    <div className="flex-1 space-y-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-grey-600 mb-1.5">Domain</p>
                        <span className="px-2.5 py-1 rounded-lg bg-accent-cyan/10 border border-accent-cyan/15 text-xs text-accent-cyan font-medium">
                          {resumeAnalysis.domain || 'General'}
                        </span>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-grey-600 mb-1.5">Top Skills</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(resumeAnalysis.skills_detected || []).slice(0, 6).map((skill, i) => (
                            <span key={i} className="px-2 py-0.5 rounded-md bg-accent-emerald/8 border border-accent-emerald/12 text-[10px] text-accent-emerald">{skill}</span>
                          ))}
                          {(resumeAnalysis.skills_detected?.length || 0) > 6 && (
                            <span className="px-2 py-0.5 rounded-md bg-white/[0.04] text-[10px] text-grey-500">+{resumeAnalysis.skills_detected.length - 6} more</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Link to="/resume" className="btn-ghost text-xs !px-4 !py-2 flex items-center gap-1.5">
                      Details <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </RevealSection>
            )}

            {/* Saved Jobs */}
            <RevealSection delay={250}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2 tracking-tight">
                  <Briefcase className="w-5 h-5 text-accent-cyan" /> Saved Jobs
                </h2>
                {loading ? (
                  <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 rounded-xl bg-white/[0.03] shimmer" />)}</div>
                ) : (data?.saved_jobs?.length || 0) > 0 ? (
                  <div className="space-y-2">
                    {data.saved_jobs.map((job) => (
                      <div key={job.job_id} className="flex items-center justify-between p-4 rounded-xl bg-white/[0.01] border border-white/[0.04] card-hover group">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-accent-cyan/15 to-blue-500/10 flex items-center justify-center flex-shrink-0">
                            <Briefcase className="w-4 h-4 text-accent-cyan" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{job.title || job.job_id}</p>
                            <p className="text-xs text-grey-500">{job.company || ''}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {job.apply_link && (
                            <a href={job.apply_link} target="_blank" rel="noopener noreferrer"
                              className="p-2 text-grey-600 hover:text-primary-400 transition-colors">
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button onClick={() => handleRemoveJob(job.job_id)} className="p-2 text-grey-600 hover:text-accent-rose transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <Briefcase className="w-8 h-8 mx-auto mb-2 text-grey-700" />
                    <p className="text-grey-500 text-sm mb-3">No saved jobs yet</p>
                    <Link to="/jobs" className="btn-primary text-xs !px-5 !py-2 inline-flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5" /> Find Jobs <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </RevealSection>

            {/* Chat History */}
            <RevealSection delay={300}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2 tracking-tight">
                  <MessageSquare className="w-5 h-5 text-primary-400" /> Chat History
                </h2>
                {chatLoading ? (
                  <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 rounded-xl bg-white/[0.03] shimmer" />)}</div>
                ) : chatSessions.length > 0 ? (
                  <div className="space-y-2">
                    {chatSessions.slice(0, 8).map((session, i) => (
                      <motion.button key={session.id}
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                        onClick={() => navigate('/chat')}
                        className="w-full flex items-center gap-4 p-4 rounded-xl bg-white/[0.01] border border-white/[0.04] card-hover text-left group">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400/15 to-accent-cyan/10 flex items-center justify-center flex-shrink-0">
                          <MessageSquare className="w-4 h-4 text-primary-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{session.title || 'New Chat'}</p>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="text-xs text-grey-500">{session.message_count || 0} messages</span>
                            <span className="text-xs text-grey-600">{formatTime(session.updated_at)}</span>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-grey-700 group-hover:text-primary-400 transition-colors" />
                      </motion.button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2 text-grey-700" />
                    <p className="text-grey-500 text-sm mb-3">No chat history yet</p>
                    <Link to="/chat" className="btn-primary text-xs !px-5 !py-2 inline-flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" /> Start Chat <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </RevealSection>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Saved Schemes */}
            <RevealSection delay={200}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2 tracking-tight">
                  <Bookmark className="w-5 h-5 text-accent-emerald" /> Saved Schemes
                </h2>
                {loading ? (
                  <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-14 rounded-xl bg-white/[0.03] shimmer" />)}</div>
                ) : (data?.saved_schemes?.length || 0) > 0 ? (
                  <div className="space-y-2">
                    {data.saved_schemes.map((s) => (
                      <div key={s.scheme_id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-white/[0.04] card-hover">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-white truncate">{s.scheme_name || s.scheme_id}</p>
                        </div>
                        <button onClick={() => handleRemoveScheme(s.scheme_id)} className="p-1.5 text-grey-600 hover:text-accent-rose transition-colors flex-shrink-0">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-grey-500 text-xs">No saved schemes</p>
                  </div>
                )}
              </div>
            </RevealSection>

            {/* Recent Checks */}
            <RevealSection delay={250}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2 tracking-tight">
                  <Clock className="w-5 h-5 text-accent-cyan" /> Recent Activity
                </h2>
                <div className="space-y-2">
                  {chatSessions.slice(0, 4).map((s, i) => (
                    <div key={i} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-3 h-3 text-grey-600" />
                        <p className="text-xs text-white truncate flex-1">{s.title || 'Chat'}</p>
                      </div>
                      <p className="text-[10px] text-grey-600 mt-0.5 ml-5">{formatTime(s.updated_at)}</p>
                    </div>
                  ))}
                  {chatSessions.length === 0 && <p className="text-grey-500 text-xs text-center py-2">No activity yet</p>}
                </div>
              </div>
            </RevealSection>

            {/* Feedback */}
            <RevealSection delay={300}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2 tracking-tight">
                  <Star className="w-5 h-5 text-accent-amber" /> Feedback
                </h2>
                {feedbackSent ? (
                  <div className="text-center py-4">
                    <Sparkles className="w-8 h-8 mx-auto mb-2 text-accent-amber" />
                    <p className="text-sm text-accent-emerald">Thank you for your feedback!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex gap-1 justify-center">
                      {[1,2,3,4,5].map(n => (
                        <button key={n} onClick={() => setFeedbackRating(n)}
                          className={`p-1 text-2xl transition-all duration-300 ${n <= feedbackRating ? 'text-accent-amber scale-110' : 'text-grey-700 hover:text-grey-500'}`}>★</button>
                      ))}
                    </div>
                    <textarea value={feedbackComment} onChange={e => setFeedbackComment(e.target.value)}
                      placeholder="Share your experience..." rows={2}
                      className="w-full glass-input px-3 py-2 text-xs text-white placeholder-grey-600 resize-none" />
                    <button onClick={handleFeedback} disabled={feedbackRating === 0}
                      className="w-full btn-primary text-xs !py-2.5 disabled:opacity-30">Submit Feedback</button>
                  </div>
                )}
              </div>
            </RevealSection>
          </div>
        </div>
      </div>
    </div>
  );
}
