import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, CheckCircle2, AlertTriangle, XCircle, ExternalLink, ChevronDown, ChevronRight, Sparkles, Loader2 } from 'lucide-react';
import { checkEligibility } from '../services/api';
import BenefitSummary from '../components/BenefitSummary';
import MissedAlert from '../components/MissedAlert';
import ActionPlan from '../components/ActionPlan';

const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];

function ResultCard({ result, index }) {
  const [expanded, setExpanded] = useState(false);
  const statusConfig = {
    eligible: { icon: CheckCircle2, color: 'text-accent-emerald', bg: 'bg-accent-emerald/[0.06] border-accent-emerald/15', badge: 'badge-eligible', label: 'Eligible' },
    partially_eligible: { icon: AlertTriangle, color: 'text-accent-amber', bg: 'bg-accent-amber/[0.06] border-accent-amber/15', badge: 'badge-partial', label: 'Partially Eligible' },
    not_eligible: { icon: XCircle, color: 'text-accent-rose', bg: 'bg-accent-rose/[0.06] border-accent-rose/15', badge: 'badge-not-eligible', label: 'Not Eligible' },
  };
  const cfg = statusConfig[result.status] || statusConfig.not_eligible;
  const Icon = cfg.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={`glass-card p-5 rounded-2xl border ${cfg.bg} card-hover cursor-pointer`}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3">
          <Icon className={`w-5 h-5 ${cfg.color} mt-0.5`} />
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">{result.scheme_name}</h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className={cfg.badge}>{cfg.label}</span>
              <span className="text-xs text-grey-500 font-mono">Score: {result.score}/{result.max_score}</span>
              <span className="text-xs text-grey-500 font-mono">Confidence: {Math.round(result.confidence * 100)}%</span>
              {result.benefit_amount && <span className="text-xs text-accent-emerald font-medium">💰 ₹{result.benefit_amount?.toLocaleString()}</span>}
            </div>
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-grey-500 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} />
      </div>
      <div className="h-1 bg-white/[0.03] rounded-full overflow-hidden mb-3">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${result.confidence * 100}%` }}
          transition={{ duration: 1, delay: index * 0.1 }}
          className={`h-full rounded-full ${
            result.status === 'eligible' ? 'bg-gradient-to-r from-accent-emerald to-green-400' :
            result.status === 'partially_eligible' ? 'bg-gradient-to-r from-accent-amber to-orange-400' :
            'bg-gradient-to-r from-accent-rose to-red-400'
          }`} />
      </div>
      {result.reasons_eligible?.length > 0 && (
        <div className="space-y-1 mb-2">
          {result.reasons_eligible.slice(0, expanded ? 10 : 2).map((r, i) => (
            <p key={i} className="text-xs text-accent-emerald/80 flex items-start gap-1.5">
              <CheckCircle2 className="w-3 h-3 mt-0.5 flex-shrink-0" /> {r}
            </p>
          ))}
        </div>
      )}
      {result.reasons_not_eligible?.length > 0 && (
        <div className="space-y-1 mb-2">
          {result.reasons_not_eligible.map((r, i) => (
            <p key={i} className="text-xs text-accent-rose/80 flex items-start gap-1.5">
              <XCircle className="w-3 h-3 mt-0.5 flex-shrink-0" /> {r}
            </p>
          ))}
        </div>
      )}
      {result.missing_info?.length > 0 && (
        <p className="text-xs text-accent-amber/70 flex items-start gap-1.5">
          <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" /> Missing: {result.missing_info.join(', ')}
        </p>
      )}
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="mt-4 pt-4 border-t border-white/[0.04] space-y-3">
            {result.benefits?.length > 0 && (
              <div>
                <p className="text-xs text-grey-500 font-semibold mb-1">Benefits:</p>
                {result.benefits.map((b, i) => (
                  <p key={i} className="text-xs text-grey-400 flex items-start gap-1.5 mb-1">
                    <ChevronRight className="w-3 h-3 text-accent-cyan mt-0.5" /> {b}
                  </p>
                ))}
              </div>
            )}
            {result.documents_required?.length > 0 && (
              <div>
                <p className="text-xs text-grey-500 font-semibold mb-1">Documents:</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.documents_required.map((d, i) => (
                    <span key={i} className="px-2.5 py-0.5 rounded-lg text-[10px] bg-white/[0.03] text-grey-400 border border-white/[0.04]">{d}</span>
                  ))}
                </div>
              </div>
            )}
            {result.next_steps?.length > 0 && (
              <div>
                <p className="text-xs text-grey-500 font-semibold mb-1">How to Apply:</p>
                {result.next_steps.map((s, i) => (
                  <p key={i} className="text-xs text-grey-400 mb-1">{i + 1}. {s}</p>
                ))}
              </div>
            )}
            {result.official_url && (
              <a href={result.official_url} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300 transition-colors">
                <ExternalLink className="w-3 h-3" /> Official Website
              </a>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function EligibilityPage() {
  const [form, setForm] = useState({ age: '', income: '', state: '', gender: '', occupation: '', social_category: '', is_rural: '', is_bpl: '' });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const payload = {};
      if (form.age) payload.age = parseInt(form.age);
      if (form.income) payload.income = parseInt(form.income);
      if (form.state) payload.state = form.state;
      if (form.gender) payload.gender = form.gender;
      if (form.occupation) payload.occupation = form.occupation;
      if (form.social_category) payload.social_category = form.social_category;
      if (form.is_rural) payload.is_rural = form.is_rural === 'true';
      if (form.is_bpl) payload.is_bpl = form.is_bpl === 'true';
      const data = await checkEligibility(payload);
      setResults(data);
    } catch { alert('Error checking eligibility. Make sure the backend is running.'); }
    finally { setLoading(false); }
  };

  const update = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));
  const selectCls = "w-full glass-input px-4 py-3 text-sm text-white bg-grey-950/60 appearance-none";

  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-14">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-xs text-accent-amber tracking-[0.15em] uppercase mb-6">
            <Zap className="w-3 h-3" /> Quick Check Mode
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold text-white mb-5 tracking-tight">
            Check Your <span className="gradient-text-warm">Eligibility</span>
          </h1>
          <p className="text-grey-500 max-w-lg mx-auto text-lg">
            Fill in your details below and instantly see all government schemes you qualify for.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-[400px_1fr] gap-8">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            className="glass-card p-8 rounded-2xl h-fit">
            <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2 tracking-tight">
              <Sparkles className="w-5 h-5 text-primary-400" /> Your Profile
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-grey-500 mb-1.5 block tracking-wide">Age *</label>
                <input type="number" value={form.age} onChange={update('age')} placeholder="e.g. 25" required
                  className="w-full glass-input px-4 py-3 text-sm text-white placeholder-grey-600" />
              </div>
              <div>
                <label className="text-xs text-grey-500 mb-1.5 block tracking-wide">Annual Income (₹)</label>
                <input type="number" value={form.income} onChange={update('income')} placeholder="e.g. 300000"
                  className="w-full glass-input px-4 py-3 text-sm text-white placeholder-grey-600" />
              </div>
              <div>
                <label className="text-xs text-grey-500 mb-1.5 block tracking-wide">State</label>
                <select value={form.state} onChange={update('state')} className={selectCls}>
                  <option value="">Select State</option>
                  {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-grey-500 mb-1.5 block tracking-wide">Gender</label>
                <select value={form.gender} onChange={update('gender')} className={selectCls}>
                  <option value="">Select</option>
                  <option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-grey-500 mb-1.5 block tracking-wide">Occupation</label>
                <select value={form.occupation} onChange={update('occupation')} className={selectCls}>
                  <option value="">Select</option>
                  <option value="farmer">Farmer</option><option value="student">Student</option>
                  <option value="self-employed">Self-Employed</option><option value="salaried">Salaried</option>
                  <option value="unemployed">Unemployed</option><option value="entrepreneur">Entrepreneur</option>
                  <option value="artisan">Artisan/Craftsperson</option><option value="homemaker">Homemaker</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-grey-500 mb-1.5 block tracking-wide">Social Category</label>
                <select value={form.social_category} onChange={update('social_category')} className={selectCls}>
                  <option value="">Select</option>
                  <option value="general">General</option><option value="obc">OBC</option>
                  <option value="sc">SC</option><option value="st">ST</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-grey-500 mb-1.5 block tracking-wide">Area</label>
                  <select value={form.is_rural} onChange={update('is_rural')} className={selectCls}>
                    <option value="">Select</option><option value="true">Rural</option><option value="false">Urban</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-grey-500 mb-1.5 block tracking-wide">BPL?</label>
                  <select value={form.is_bpl} onChange={update('is_bpl')} className={selectCls}>
                    <option value="">Select</option><option value="true">Yes</option><option value="false">No</option>
                  </select>
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full btn-primary !py-3.5 flex items-center justify-center gap-2 mt-2">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                {loading ? 'Checking...' : 'Check Eligibility'}
              </button>
            </form>
          </motion.div>

          <div className="space-y-4">
            {!results && !loading && (
              <div className="glass-card p-16 rounded-2xl text-center">
                <Sparkles className="w-12 h-12 mx-auto mb-4 text-grey-700" />
                <p className="text-grey-500">Fill the form and click "Check Eligibility" to see your results</p>
              </div>
            )}
            {results && (
              <>
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
                  className="glass-card p-5 rounded-2xl flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-6">
                    {[
                      { val: results.eligible?.length || 0, label: 'Eligible', color: 'text-accent-emerald' },
                      { val: results.partially_eligible?.length || 0, label: 'Partial', color: 'text-accent-amber' },
                      { val: results.not_eligible?.length || 0, label: 'Not Eligible', color: 'text-accent-rose' },
                    ].map(s => (
                      <div key={s.label} className="text-center">
                        <div className={`text-2xl font-bold ${s.color} font-mono`}>{s.val}</div>
                        <div className="text-xs text-grey-500">{s.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-grey-500 font-mono">Profile: {Math.round((results.profile_completeness || 0) * 100)}% complete</div>
                </motion.div>
                <BenefitSummary summary={results.benefit_summary} />
                <MissedAlert missed={results.missed_schemes} />
                <ActionPlan plans={results.action_plans} />
                {results.eligible?.map((r, i) => <ResultCard key={r.scheme_id} result={r} index={i} />)}
                {results.partially_eligible?.map((r, i) => <ResultCard key={r.scheme_id} result={r} index={i + (results.eligible?.length || 0)} />)}
                {results.not_eligible?.slice(0, 5).map((r, i) => <ResultCard key={r.scheme_id} result={r} index={i + (results.eligible?.length || 0) + (results.partially_eligible?.length || 0)} />)}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
