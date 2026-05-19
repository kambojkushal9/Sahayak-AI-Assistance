import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Mic, MicOff, RotateCcw, Globe, Bot, User, ExternalLink, ChevronRight, Sparkles, MessageSquare, Clock, Plus, Trash2 } from 'lucide-react';
import { useChat } from '../hooks/useChat';
import { useAuth } from '../contexts/AuthContext';
import { getUserChatSessions, getChatMessages } from '../services/api';
import GoalSelector from '../components/GoalSelector';
import BenefitSummary from '../components/BenefitSummary';
import MissedAlert from '../components/MissedAlert';
import ActionPlan from '../components/ActionPlan';
import { motion } from "framer-motion";

function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 chat-bubble-bot">
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center flex-shrink-0">
        <Bot className="w-4 h-4 text-white" />
      </div>
      <div className="glass-card px-5 py-3 rounded-2xl rounded-tl-md">
        <div className="flex gap-1.5">
          <div className="w-2 h-2 rounded-full bg-primary-400 typing-dot" />
          <div className="w-2 h-2 rounded-full bg-primary-400 typing-dot" />
          <div className="w-2 h-2 rounded-full bg-primary-400 typing-dot" />
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse chat-bubble-user' : 'chat-bubble-bot'}`}>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${isUser ? 'bg-gradient-to-br from-accent-emerald to-green-500' : 'bg-gradient-to-br from-primary-500 to-accent-cyan'
        }`}>
        {isUser ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
      </div>
      <div className={`max-w-[75%] ${isUser ? 'text-right' : ''}`}>
        <div className={`inline-block px-5 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${isUser
          ? 'bg-gradient-to-r from-primary-600 to-primary-500 text-white rounded-tr-md shadow-lg shadow-primary-500/20'
          : 'glass-card rounded-tl-md text-dark-200'
          }`}>
          {message.content}
        </div>
      </div>
    </div>
  );
}

function SchemeCard({ scheme }) {
  const statusColors = { '✅': 'badge-eligible', '⚠️': 'badge-partial', '❌': 'badge-not-eligible' };
  const statusClass = Object.entries(statusColors).find(([k]) => scheme.status?.includes(k))?.[1] || 'badge-partial';

  return (
    <div className="glass-card p-5 rounded-2xl card-hover animate-slide-up">
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-semibold text-white text-sm flex-1">{scheme.scheme_name}</h4>
        <span className={statusClass}>{scheme.status}</span>
      </div>
      {scheme.confidence && (
        <div className="mb-3">
          <div className="flex justify-between text-xs text-dark-400 mb-1"><span>Confidence</span><span>{scheme.confidence}</span></div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary-500 to-accent-cyan rounded-full transition-all duration-1000" style={{ width: scheme.confidence }} />
          </div>
        </div>
      )}
      {scheme.benefit_amount && (
        <div className="mb-2 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/10 inline-block">
          <span className="text-[10px] text-emerald-400 font-medium">💰 ₹{scheme.benefit_amount?.toLocaleString()} / {scheme.benefit_type}</span>
        </div>
      )}
      {scheme.benefits?.length > 0 && (
        <div className="mb-3">
          <ul className="space-y-1">
            {scheme.benefits.slice(0, 2).map((b, i) => (
              <li key={i} className="text-xs text-dark-300 flex items-start gap-1.5">
                <ChevronRight className="w-3 h-3 text-accent-emerald mt-0.5 flex-shrink-0" />{b}
              </li>
            ))}
          </ul>
        </div>
      )}
      {scheme.official_url && (
        <a href={scheme.official_url} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300 transition-colors">
          <ExternalLink className="w-3 h-3" /> Official Website
        </a>
      )}
    </div>
  );
}

function ProfileSidebar({ profile }) {
  if (!profile) return null;
  const fields = [
    { key: 'age', label: 'Age', icon: '🎂' },
    { key: 'income', label: 'Income', icon: '💰', format: v => `₹${Number(v).toLocaleString()}` },
    { key: 'state', label: 'State', icon: '📍' },
    { key: 'gender', label: 'Gender', icon: '👤' },
    { key: 'occupation', label: 'Occupation', icon: '💼' },
    { key: 'social_category', label: 'Category', icon: '🏷️' },
  ];
  const filled = fields.filter(f => profile[f.key] != null);
  if (filled.length === 0) return null;

  return (
    <div className="glass-card p-5 rounded-2xl animate-fade-in">
      <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-primary-400" /> Your Profile
      </h3>
      <div className="space-y-2">
        {filled.map(f => (
          <div key={f.key} className="flex items-center justify-between text-xs">
            <span className="text-dark-400">{f.icon} {f.label}</span>
            <span className="text-white font-medium">{f.format ? f.format(profile[f.key]) : profile[f.key]}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 pt-3 border-t border-white/5">
        <div className="flex justify-between text-xs text-dark-400 mb-1">
          <span>Completeness</span><span>{Math.round((filled.length / fields.length) * 100)}%</span>
        </div>
        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-accent-emerald to-accent-cyan rounded-full transition-all duration-700"
            style={{ width: `${(filled.length / fields.length) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

function ChatHistorySidebar({ sessions, activeSessionId, onSelectSession, onNewChat }) {
  return (
    <div className="glass-card p-4 rounded-2xl">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Clock className="w-4 h-4 text-accent-cyan" /> Chat History
        </h3>
        <button onClick={onNewChat} className="p-1.5 rounded-lg hover:bg-white/5 text-dark-400 hover:text-white transition-all" title="New Chat">
          <Plus className="w-4 h-4" />
        </button>
      </div>
      <div className="space-y-1 max-h-60 overflow-y-auto">
        {sessions.length > 0 ? sessions.map(session => (
          <button key={session.id} onClick={() => onSelectSession(session)}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all duration-200 flex items-center gap-2 ${session.id === activeSessionId
              ? 'bg-primary-500/15 text-primary-300 border border-primary-500/20'
              : 'text-dark-300 hover:bg-white/5 hover:text-white'
              }`}>
            <MessageSquare className="w-3 h-3 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="truncate">{session.title || 'New Chat'}</p>
              <p className="text-[10px] text-dark-500 mt-0.5">
                {session.message_count || 0} messages
              </p>
            </div>
          </button>
        )) : (
          <p className="text-xs text-dark-500 text-center py-4">No previous chats</p>
        )}
      </div>
    </div>
  );
}

export default function ChatPage() {
  const { user } = useAuth();
  const userId = user?.id;

  const {
    messages, loading, profile, schemes, suggestions, agentState,
    language, setLanguage, goal, selectGoal,
    missedSchemes, benefitSummary, actionPlans,
    send, reset, sessionId, setMessages, setSessionId,
  } = useChat(userId);

  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showGoals, setShowGoals] = useState(true);
  const [chatSessions, setChatSessions] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  // Load chat sessions
  const loadSessions = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await getUserChatSessions(userId);
      setChatSessions(data.sessions || []);
    } catch { }
  }, [userId]);

  useEffect(() => { loadSessions(); }, [loadSessions]);

  // Reload sessions when messages change
  useEffect(() => {
    if (messages.length > 0) {
      const timer = setTimeout(loadSessions, 1000);
      return () => clearTimeout(timer);
    }
  }, [messages.length, loadSessions]);

  const handleGoalSelect = (g) => { setShowGoals(false); selectGoal(g); };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) { send(input); setInput(''); setShowGoals(false); }
  };

  const handleVoice = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) { alert('Speech recognition not supported'); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.onresult = (e) => { setInput(e.results[0][0].transcript); setIsListening(false); };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    setIsListening(true);
    recognition.start();
  };

  const handleReset = () => { reset(); setShowGoals(true); loadSessions(); };

  const handleSelectSession = async (session) => {
    try {
      const data = await getChatMessages(session.id);
      const msgs = (data.messages || []).map(m => ({
        role: m.role,
        content: m.content,
        timestamp: new Date(m.timestamp).getTime(),
      }));
      setMessages(msgs);
      setSessionId(session.id);
      setShowGoals(false);
    } catch { }
  };

  return (
    <div className="min-h-screen pt-20 pb-4 px-4">
      <div className="max-w-7xl mx-auto h-[calc(100vh-6rem)] flex gap-4">
        {/* Sidebar */}
        <div className="hidden lg:flex flex-col gap-4 w-72 flex-shrink-0 overflow-y-auto pr-1">
          <ChatHistorySidebar
            sessions={chatSessions}
            activeSessionId={sessionId}
            onSelectSession={handleSelectSession}
            onNewChat={handleReset}
          />
          <ProfileSidebar profile={profile} />
          <BenefitSummary summary={benefitSummary} language={language} />
          <MissedAlert missed={missedSchemes} language={language} />
          <ActionPlan plans={actionPlans} language={language} />

          {schemes && schemes.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white">Matched Schemes</h3>
              {schemes.map((s, i) => <SchemeCard key={i} scheme={s} />)}
            </div>
          )}

          <div className="glass-card p-4 rounded-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-dark-400">Language</span>
              <div className="flex gap-1">
                <button onClick={() => setLanguage('en')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${language === 'en' ? 'bg-primary-500/20 text-primary-300' : 'text-dark-400 hover:text-white'}`}>EN</button>
                <button onClick={() => setLanguage('hi')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${language === 'hi' ? 'bg-primary-500/20 text-primary-300' : 'text-dark-400 hover:text-white'}`}>हिं</button>
              </div>
            </div>
            <button onClick={handleReset} className="w-full btn-ghost text-xs !py-2 flex items-center justify-center gap-2 mt-2">
              <RotateCcw className="w-3 h-3" /> New Conversation
            </button>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col glass-card rounded-2xl overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center shadow-lg shadow-primary-500/20">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Sahayak AI</h2>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs text-dark-400">
                    {agentState === 'collecting_profile' ? 'Gathering your details...' :
                      agentState === 'retrieving_schemes' ? 'Searching schemes...' :
                        agentState === 'evaluating' ? 'Evaluating eligibility...' :
                          agentState === 'explaining_results' ? 'Results ready' : 'Online'}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 lg:hidden">
              <button onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')} className="p-2 text-dark-400 hover:text-white"><Globe className="w-5 h-5" /></button>
              <button onClick={handleReset} className="p-2 text-dark-400 hover:text-white"><RotateCcw className="w-5 h-5" /></button>
            </div>
          </div>

          {/* Messages / Goal Selector */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {showGoals && messages.length === 0 ? (
              <GoalSelector onSelect={handleGoalSelect} language={language} />
            ) : (
              <>
                {messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 120, delay: 0.05 }}
                  >
                    <MessageBubble message={msg} />
                  </motion.div>
                ))}
                {loading && <TypingIndicator />}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions */}
          {suggestions.length > 0 && !loading && (
            <div className="px-6 pb-2 flex flex-wrap gap-2 animate-fade-in">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => { send(s); setShowGoals(false); }}
                  className="px-4 py-1.5 rounded-full glass text-xs text-dark-300 hover:text-white hover:border-primary-500/30 transition-all">{s}</button>
              ))}
            </div>
          )}

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-4 border-t border-white/5">
            <div className="flex items-center gap-3">
              <button type="button" onClick={handleVoice}
                className={`p-3 rounded-xl transition-all ${isListening ? 'bg-rose-500/20 text-rose-400 animate-pulse' : 'text-dark-400 hover:text-white hover:bg-white/5'}`}>
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <input type="text" value={input} onChange={e => setInput(e.target.value)}
                placeholder={language === 'hi' ? 'अपना संदेश लिखें...' : 'Type your message...'}
                disabled={loading} className="flex-1 glass-input px-5 py-3 text-sm text-white placeholder-dark-500" />
              <button type="submit" disabled={loading || !input.trim()}
                className="p-3 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white disabled:opacity-30 hover:shadow-lg hover:shadow-primary-500/30 transition-all">
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
