import { useState, useEffect, useCallback } from 'react';
import { LayoutDashboard, Bookmark, Clock, Star, Trash2, Sparkles, MessageSquare, ArrowRight, User as UserIcon, Mail, Calendar } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useDashboard } from '../hooks/useDashboard';
import { useScrollReveal } from '../hooks/useAnimations';
import { getUserChatSessions } from '../services/api';
import BenefitSummary from '../components/BenefitSummary';

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal(0.15);
  return (
    <div ref={ref} className={`transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}>{children}</div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const userId = user?.id;
  const { data, loading, remove, feedback } = useDashboard(userId);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [chatSessions, setChatSessions] = useState([]);
  const [chatLoading, setChatLoading] = useState(true);
  const navigate = useNavigate();

  // Load chat sessions
  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      try {
        const data = await getUserChatSessions(userId);
        setChatSessions(data.sessions || []);
      } catch {}
      setChatLoading(false);
    };
    load();
  }, [userId]);

  const handleFeedback = async () => {
    if (feedbackRating > 0) {
      await feedback(feedbackRating, feedbackComment);
      setFeedbackSent(true);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header with User Info */}
        <RevealSection className="mb-12">
          <div className="glass-card p-6 sm:p-8 rounded-2xl flex flex-col sm:flex-row items-center gap-6">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-emerald flex items-center justify-center text-2xl font-bold text-white shadow-xl shadow-primary-500/20">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="" className="w-full h-full rounded-2xl object-cover" />
              ) : (
                user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'
              )}
            </div>
            <div className="text-center sm:text-left flex-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/20 text-xs text-primary-300 mb-2">
                <Sparkles className="w-3 h-3" /> Welcome back
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-1">{user?.name || 'User'}</h1>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm text-dark-400">
                <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />{user?.email}</span>
                {user?.provider && user.provider !== 'email' && (
                  <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/5 text-xs capitalize">{user.provider} account</span>
                )}
              </div>
            </div>
            <Link to="/chat" className="btn-primary text-sm !px-6 !py-2.5 flex items-center gap-2">
              <MessageSquare className="w-4 h-4" /> New Chat <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </RevealSection>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Chat History */}
            <RevealSection delay={100}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary-400" /> Chat History
                </h2>
                {chatLoading ? (
                  <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 rounded-xl bg-white/5 shimmer" />)}</div>
                ) : chatSessions.length > 0 ? (
                  <div className="space-y-2">
                    {chatSessions.slice(0, 10).map((session) => (
                      <button key={session.id} onClick={() => navigate('/chat')}
                        className="w-full flex items-center gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 card-hover text-left group">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-cyan/20 flex items-center justify-center flex-shrink-0 group-hover:from-primary-500/30 group-hover:to-accent-cyan/30 transition-all">
                          <MessageSquare className="w-4 h-4 text-primary-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{session.title || 'New Chat'}</p>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="text-xs text-dark-400">{session.message_count || 0} messages</span>
                            <span className="text-xs text-dark-500">{formatTime(session.updated_at)}</span>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-dark-600 group-hover:text-primary-400 transition-colors" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <MessageSquare className="w-10 h-10 mx-auto mb-3 text-dark-600" />
                    <p className="text-dark-400 text-sm mb-4">No chat history yet</p>
                    <Link to="/chat" className="btn-primary text-sm !px-6 !py-2 inline-flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" /> Start Your First Chat <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </div>
            </RevealSection>

            {/* Saved Schemes */}
            <RevealSection delay={200}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Bookmark className="w-5 h-5 text-primary-400" /> Saved Schemes
                </h2>
                {loading ? (
                  <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 rounded-xl bg-white/5 shimmer" />)}</div>
                ) : data?.saved_schemes?.length > 0 ? (
                  <div className="space-y-3">
                    {data.saved_schemes.map((s) => (
                      <div key={s.scheme_id} className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/5 card-hover">
                        <div>
                          <p className="text-sm font-medium text-white">{s.scheme_name || s.scheme_id}</p>
                          <p className="text-xs text-dark-400">Saved {s.saved_at ? formatDate(s.saved_at) : ''}</p>
                        </div>
                        <button onClick={() => remove(s.scheme_id)} className="p-2 text-dark-500 hover:text-rose-400 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Bookmark className="w-10 h-10 mx-auto mb-3 text-dark-600" />
                    <p className="text-dark-400 text-sm mb-4">No saved schemes yet</p>
                    <Link to="/chat" className="btn-primary text-sm !px-6 !py-2 inline-flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" /> Find Schemes <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </div>
            </RevealSection>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Recent Checks */}
            <RevealSection delay={200}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-accent-cyan" /> Recent Checks
                </h2>
                {data?.recent_checks?.length > 0 ? (
                  <div className="space-y-3">
                    {data.recent_checks.slice(0, 5).map((c, i) => (
                      <div key={i} className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <p className="text-xs text-dark-400">{c.timestamp ? formatDate(c.timestamp) : 'Recent'}</p>
                        <p className="text-xs text-white mt-1">
                          {c.results?.eligible?.length || 0} eligible, {c.results?.partially_eligible?.length || 0} partial
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-dark-400 text-sm text-center py-4">No checks yet</p>
                )}
              </div>
            </RevealSection>

            {/* Quick Stats */}
            <RevealSection delay={250}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <LayoutDashboard className="w-5 h-5 text-accent-emerald" /> Quick Stats
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-primary-500/5 border border-primary-500/10 text-center">
                    <p className="text-2xl font-bold text-primary-400">{chatSessions.length}</p>
                    <p className="text-xs text-dark-400 mt-0.5">Chats</p>
                  </div>
                  <div className="p-3 rounded-xl bg-accent-emerald/5 border border-accent-emerald/10 text-center">
                    <p className="text-2xl font-bold text-accent-emerald">{data?.saved_schemes?.length || 0}</p>
                    <p className="text-xs text-dark-400 mt-0.5">Saved</p>
                  </div>
                  <div className="p-3 rounded-xl bg-accent-cyan/5 border border-accent-cyan/10 text-center">
                    <p className="text-2xl font-bold text-accent-cyan">{data?.recent_checks?.length || 0}</p>
                    <p className="text-xs text-dark-400 mt-0.5">Checks</p>
                  </div>
                  <div className="p-3 rounded-xl bg-accent-amber/5 border border-accent-amber/10 text-center">
                    <p className="text-2xl font-bold text-accent-amber">
                      {chatSessions.reduce((acc, s) => acc + (s.message_count || 0), 0)}
                    </p>
                    <p className="text-xs text-dark-400 mt-0.5">Messages</p>
                  </div>
                </div>
              </div>
            </RevealSection>

            {/* Feedback */}
            <RevealSection delay={300}>
              <div className="glass-card p-6 rounded-2xl">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Star className="w-5 h-5 text-accent-amber" /> Feedback
                </h2>
                {feedbackSent ? (
                  <div className="text-center py-4">
                    <Sparkles className="w-8 h-8 mx-auto mb-2 text-accent-amber" />
                    <p className="text-sm text-emerald-400">Thank you for your feedback!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex gap-1 justify-center">
                      {[1,2,3,4,5].map(n => (
                        <button key={n} onClick={() => setFeedbackRating(n)}
                          className={`p-1 text-2xl transition-all ${n <= feedbackRating ? 'text-accent-amber scale-110' : 'text-dark-600 hover:text-dark-400'}`}>
                          ★
                        </button>
                      ))}
                    </div>
                    <textarea value={feedbackComment} onChange={e => setFeedbackComment(e.target.value)}
                      placeholder="Share your experience..." rows={2}
                      className="w-full glass-input px-3 py-2 text-xs text-white placeholder-dark-500 resize-none" />
                    <button onClick={handleFeedback} disabled={feedbackRating === 0}
                      className="w-full btn-primary text-xs !py-2 disabled:opacity-30">Submit Feedback</button>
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
