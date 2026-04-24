import { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, RotateCcw, Globe, Bot, User, ExternalLink, ChevronRight, Sparkles } from 'lucide-react';
import { useChat } from '../hooks/useChat';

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
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
        isUser ? 'bg-gradient-to-br from-accent-emerald to-green-500' : 'bg-gradient-to-br from-primary-500 to-accent-cyan'
      }`}>
        {isUser ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
      </div>
      <div className={`max-w-[75%] ${isUser ? 'text-right' : ''}`}>
        <div className={`inline-block px-5 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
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
  const statusColors = {
    '✅': 'badge-eligible',
    '⚠️': 'badge-partial',
    '❌': 'badge-not-eligible',
  };
  const statusClass = Object.entries(statusColors).find(([k]) => scheme.status?.includes(k))?.[1] || 'badge-partial';

  return (
    <div className="glass-card p-5 rounded-2xl card-hover animate-slide-up">
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-semibold text-white text-sm flex-1">{scheme.scheme_name}</h4>
        <span className={statusClass}>{scheme.status}</span>
      </div>
      {scheme.confidence && (
        <div className="mb-3">
          <div className="flex justify-between text-xs text-dark-400 mb-1">
            <span>Confidence</span><span>{scheme.confidence}</span>
          </div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary-500 to-accent-cyan rounded-full transition-all duration-1000"
              style={{ width: scheme.confidence }} />
          </div>
        </div>
      )}
      {scheme.benefits?.length > 0 && (
        <div className="mb-3">
          <p className="text-xs text-dark-400 mb-1">Key Benefits:</p>
          <ul className="space-y-1">
            {scheme.benefits.slice(0, 2).map((b, i) => (
              <li key={i} className="text-xs text-dark-300 flex items-start gap-1.5">
                <ChevronRight className="w-3 h-3 text-accent-emerald mt-0.5 flex-shrink-0" />
                {b}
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
          <span>Completeness</span>
          <span>{Math.round((filled.length / fields.length) * 100)}%</span>
        </div>
        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-accent-emerald to-accent-cyan rounded-full transition-all duration-700"
            style={{ width: `${(filled.length / fields.length) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  const { messages, loading, profile, schemes, suggestions, agentState, language, setLanguage, send, reset } = useChat();
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (messages.length === 0) {
      send('Hello, I need help finding government schemes I am eligible for.');
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) {
      send(input);
      setInput('');
    }
  };

  const handleVoice = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      alert('Speech recognition not supported in this browser');
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    setIsListening(true);
    recognition.start();
  };

  return (
    <div className="min-h-screen pt-20 pb-4 px-4">
      <div className="max-w-7xl mx-auto h-[calc(100vh-6rem)] flex gap-4">
        {/* Sidebar */}
        <div className="hidden lg:flex flex-col gap-4 w-72 flex-shrink-0">
          <ProfileSidebar profile={profile} />

          {schemes && schemes.length > 0 && (
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              <h3 className="text-sm font-semibold text-white mb-2">Matched Schemes</h3>
              {schemes.map((s, i) => <SchemeCard key={i} scheme={s} />)}
            </div>
          )}

          <div className="glass-card p-4 rounded-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-dark-400">Language</span>
              <div className="flex gap-1">
                <button onClick={() => setLanguage('en')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${language === 'en' ? 'bg-primary-500/20 text-primary-300' : 'text-dark-400 hover:text-white'}`}>
                  EN
                </button>
                <button onClick={() => setLanguage('hi')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${language === 'hi' ? 'bg-primary-500/20 text-primary-300' : 'text-dark-400 hover:text-white'}`}>
                  हिं
                </button>
              </div>
            </div>
            <button onClick={reset}
              className="w-full btn-ghost text-xs !py-2 flex items-center justify-center gap-2 mt-2">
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
                     agentState === 'explaining_results' ? 'Results ready' : 'Online'}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 lg:hidden">
              <button onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')} className="p-2 text-dark-400 hover:text-white">
                <Globe className="w-5 h-5" />
              </button>
              <button onClick={reset} className="p-2 text-dark-400 hover:text-white">
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {messages.map((msg, i) => <MessageBubble key={i} message={msg} />)}
            {loading && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions */}
          {suggestions.length > 0 && !loading && (
            <div className="px-6 pb-2 flex flex-wrap gap-2 animate-fade-in">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => { send(s); }}
                  className="px-4 py-1.5 rounded-full glass text-xs text-dark-300 hover:text-white hover:border-primary-500/30 transition-all">
                  {s}
                </button>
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
              <input ref={inputRef} type="text" value={input} onChange={e => setInput(e.target.value)}
                placeholder={language === 'hi' ? 'अपना संदेश लिखें...' : 'Type your message...'}
                disabled={loading}
                className="flex-1 glass-input px-5 py-3 text-sm text-white placeholder-dark-500" />
              <button type="submit" disabled={loading || !input.trim()}
                className="p-3 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white disabled:opacity-30 hover:shadow-lg hover:shadow-primary-500/30 transition-all disabled:hover:shadow-none">
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
