import { useState, useCallback, useRef } from 'react';
import { sendMessage, clearSession } from '../services/api';

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [schemes, setSchemes] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [agentState, setAgentState] = useState('collecting_profile');
  const [language, setLanguage] = useState('en');
  const sessionId = useRef(`session_${Date.now()}_${Math.random().toString(36).slice(2)}`);

  const send = useCallback(async (text) => {
    if (!text.trim() || loading) return;
    const userMsg = { role: 'user', content: text, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setSuggestions([]);

    try {
      const data = await sendMessage(sessionId.current, text, language);
      const botMsg = { role: 'assistant', content: data.reply, timestamp: Date.now(), schemes: data.schemes };
      setMessages(prev => [...prev, botMsg]);
      if (data.profile) setProfile(data.profile);
      if (data.schemes) setSchemes(data.schemes);
      if (data.suggestions) setSuggestions(data.suggestions);
      if (data.agent_state) setAgentState(data.agent_state);
    } catch (err) {
      const errMsg = { role: 'assistant', content: '❌ Sorry, something went wrong. Please try again.', timestamp: Date.now() };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }, [loading, language]);

  const reset = useCallback(async () => {
    try { await clearSession(sessionId.current); } catch {}
    sessionId.current = `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    setMessages([]);
    setProfile(null);
    setSchemes(null);
    setSuggestions([]);
    setAgentState('collecting_profile');
  }, []);

  return { messages, loading, profile, schemes, suggestions, agentState, language, setLanguage, send, reset };
}
