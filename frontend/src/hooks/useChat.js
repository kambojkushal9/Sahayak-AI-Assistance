import { useState, useCallback, useRef } from 'react';
import { sendMessage, clearSession } from '../services/api';

export function useChat(userId = null) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [schemes, setSchemes] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [agentState, setAgentState] = useState('collecting_profile');
  const [language, setLanguage] = useState('en');
  const [goal, setGoal] = useState(null);
  const [missedSchemes, setMissedSchemes] = useState(null);
  const [benefitSummary, setBenefitSummary] = useState(null);
  const [actionPlans, setActionPlans] = useState(null);
  const [explainability, setExplainability] = useState(null);
  const sessionIdRef = useRef(`session_${Date.now()}_${Math.random().toString(36).slice(2)}`);
  const [sessionId, setSessionIdState] = useState(sessionIdRef.current);

  const setSessionId = useCallback((id) => {
    sessionIdRef.current = id;
    setSessionIdState(id);
  }, []);

  const send = useCallback(async (text, selectedGoal = null) => {
    if (!text.trim() || loading) return;
    const userMsg = { role: 'user', content: text, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setSuggestions([]);

    const currentGoal = selectedGoal || goal;

    try {
      const data = await sendMessage(sessionIdRef.current, text, language, currentGoal, userId);
      const botMsg = { role: 'assistant', content: data.reply, timestamp: Date.now(), schemes: data.schemes };
      setMessages(prev => [...prev, botMsg]);
      if (data.profile) setProfile(data.profile);
      if (data.schemes) setSchemes(data.schemes);
      if (data.suggestions) setSuggestions(data.suggestions);
      if (data.agent_state) setAgentState(data.agent_state);
      if (data.missed_schemes) setMissedSchemes(data.missed_schemes);
      if (data.benefit_summary) setBenefitSummary(data.benefit_summary);
      if (data.action_plans) setActionPlans(data.action_plans);
      if (data.explainability) setExplainability(data.explainability);
      if (data.language) setLanguage(data.language);
    } catch (err) {
      const errMsg = { role: 'assistant', content: '❌ Sorry, something went wrong. Please try again.', timestamp: Date.now() };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }, [loading, language, goal, userId]);

  const selectGoal = useCallback((selectedGoal) => {
    setGoal(selectedGoal);
    const goalMessages = {
      house: "I want to find government schemes for getting a house",
      education: "I'm looking for education and scholarship schemes",
      job: "I need help finding employment and job-related schemes",
      career: "I want career guidance with job matching and skill recommendations",
      farming: "I'm a farmer looking for agriculture-related government schemes",
      health: "I want to find health insurance and medical schemes",
      business: "I'm interested in business loans and entrepreneurship schemes",
    };
    send(goalMessages[selectedGoal] || `I want help with ${selectedGoal}`, selectedGoal);
  }, [send]);

  const reset = useCallback(async () => {
    try { await clearSession(sessionIdRef.current); } catch { }
    const newId = `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    sessionIdRef.current = newId;
    setSessionIdState(newId);
    setMessages([]);
    setProfile(null);
    setSchemes(null);
    setSuggestions([]);
    setAgentState('collecting_profile');
    setGoal(null);
    setMissedSchemes(null);
    setBenefitSummary(null);
    setActionPlans(null);
    setExplainability(null);
  }, []);

  return {
    messages, loading, profile, schemes, suggestions, agentState,
    language, setLanguage, goal, setGoal, selectGoal,
    missedSchemes, benefitSummary, actionPlans, explainability,
    send, reset,
    sessionId, setSessionId, setMessages,
  };
}
