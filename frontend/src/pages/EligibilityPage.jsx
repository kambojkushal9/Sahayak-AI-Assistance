import { useState } from 'react';
import { Zap, CheckCircle2, AlertTriangle, XCircle, ExternalLink, ChevronDown, ChevronRight, Sparkles, Loader2 } from 'lucide-react';
import { checkEligibility } from '../services/api';
import BenefitSummary from '../components/BenefitSummary';
import MissedAlert from '../components/MissedAlert';
import ActionPlan from '../components/ActionPlan';

const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];

function ResultCard({ result, index }) {
  const [expanded, setExpanded] = useState(false);
  const statusConfig = {
    eligible: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', badge: 'badge-eligible', label: 'Eligible' },
    partially_eligible: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', badge: 'badge-partial', label: 'Partially Eligible' },
    not_eligible: { icon: XCircle, color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500/20', badge: 'badge-not-eligible', label: 'Not Eligible' },
  };
  const cfg = statusConfig[result.status] || statusConfig.not_eligible;
  const Icon = cfg.icon;

  return (
    <div className={`glass-card p-5 rounded-2xl border ${cfg.bg} card-hover animate-slide-up cursor-pointer`}
      style={{ animationDelay: `${index * 100}ms` }} onClick={() => setExpanded(!expanded)}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3">
          <Icon className={`w-5 h-5 ${cfg.color} mt-0.5`} />
          <div>
            <h3 className="text-sm font-bold text-white">{result.scheme_name}</h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className={cfg.badge}>{cfg.label}</span>
              <span className="text-xs text-dark-400">Score: {result.score}/{result.max_score}</span>
              <span className="text-xs text-dark-400">Confidence: {Math.round(result.confidence * 100)}%</span>
              {result.benefit_amount && (
                <span className="text-xs text-emerald-400 font-medium">💰 ₹{result.benefit_amount?.toLocaleString()}</span>
              )}
            </div>
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-dark-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </div>
      <div className="h-1 bg-white/5 rounded-full overflow-hidden mb-3">
        <div className={`h-full rounded-full transition-all duration-1000 ${
          result.status === 'eligible' ? 'bg-gradient-to-r from-emerald-500 to-green-400' :
          result.status === 'partially_eligible' ? 'bg-gradient-to-r from-amber-500 to-orange-400' :
          'bg-gradient-to-r from-rose-500 to-red-400'
        }`} style={{ width: `${result.confidence * 100}%` }} />
      </div>
      {result.reasons_eligible?.length > 0 && (
        <div className="space-y-1 mb-2">
          {result.reasons_eligible.slice(0, expanded ? 10 : 2).map((r, i) => (
            <p key={i} className="text-xs text-emerald-400/80 flex items-start gap-1.5">
              <CheckCircle2 className="w-3 h-3 mt-0.5 flex-shrink-0" /> {r}
            </p>
          ))}
        </div>
      )}
      {result.reasons_not_eligible?.length > 0 && (
        <div className="space-y-1 mb-2">
          {result.reasons_not_eligible.map((r, i) => (
            <p key={i} className="text-xs text-rose-400/80 flex items-start gap-1.5">
              <XCircle className="w-3 h-3 mt-0.5 flex-shrink-0" /> {r}
            </p>
          ))}
        </div>
      )}
      {result.missing_info?.length > 0 && (
        <p className="text-xs text-amber-400/70 flex items-start gap-1.5">
          <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" /> Missing: {result.missing_info.join(', ')}
        </p>
      )}
      {expanded && (
        <div className="mt-4 pt-4 border-t border-white/5 space-y-3 animate-slide-up">
          {result.benefits?.length > 0 && (
            <div>
              <p className="text-xs text-dark-400 font-semibold mb-1">Benefits:</p>
              {result.benefits.map((b, i) => (
                <p key={i} className="text-xs text-dark-300 flex items-start gap-1.5 mb-1">
                  <ChevronRight className="w-3 h-3 text-accent-cyan mt-0.5" /> {b}
                </p>
              ))}
            </div>
          )}
          {result.documents_required?.length > 0 && (
            <div>
              <p className="text-xs text-dark-400 font-semibold mb-1">Documents:</p>
              <div className="flex flex-wrap gap-1.5">
                {result.documents_required.map((d, i) => (
                  <span key={i} className="px-2 py-0.5 rounded text-[10px] bg-white/5 text-dark-300">{d}</span>
                ))}
              </div>
            </div>
          )}
          {result.next_steps?.length > 0 && (
            <div>
              <p className="text-xs text-dark-400 font-semibold mb-1">How to Apply:</p>
              {result.next_steps.map((s, i) => (
                <p key={i} className="text-xs text-dark-300 mb-1">{i + 1}. {s}</p>
              ))}
            </div>
          )}
          {result.official_url && (
            <a href={result.official_url} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300">
              <ExternalLink className="w-3 h-3" /> Official Website
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function EligibilityPage() {
  const [form, setForm] = useState({ age: '', income: '', state: '', gender: '', occupation: '', social_category: '', is_rural: '', is_bpl: '' });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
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

  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-xs text-accent-amber mb-4">
            <Zap className="w-3 h-3" /> QUICK CHECK MODE
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">
            Check Your <span className="gradient-text-warm">Eligibility</span>
          </h1>
          <p className="text-dark-400 max-w-lg mx-auto">
            Fill in your details below and instantly see all government schemes you qualify for.
          </p>
        </div>

        <div className="grid lg:grid-cols-[400px_1fr] gap-8">
          {/* Form */}
          <div className="glass-card p-8 rounded-2xl animate-slide-up h-fit" style={{ animationDelay: '0.1s' }}>
            <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary-400" /> Your Profile
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Age *</label>
                <input type="number" value={form.age} onChange={update('age')} placeholder="e.g. 25" required
                  className="w-full glass-input px-4 py-2.5 text-sm text-white placeholder-dark-500" />
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Annual Income (₹)</label>
                <input type="number" value={form.income} onChange={update('income')} placeholder="e.g. 300000"
                  className="w-full glass-input px-4 py-2.5 text-sm text-white placeholder-dark-500" />
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1 block">State</label>
                <select value={form.state} onChange={update('state')} className="w-full glass-input px-4 py-2.5 text-sm text-white bg-dark-900/60">
                  <option value="">Select State</option>
                  {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Gender</label>
                <select value={form.gender} onChange={update('gender')} className="w-full glass-input px-4 py-2.5 text-sm text-white bg-dark-900/60">
                  <option value="">Select</option>
                  <option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Occupation</label>
                <select value={form.occupation} onChange={update('occupation')} className="w-full glass-input px-4 py-2.5 text-sm text-white bg-dark-900/60">
                  <option value="">Select</option>
                  <option value="farmer">Farmer</option><option value="student">Student</option>
                  <option value="self-employed">Self-Employed</option><option value="salaried">Salaried</option>
                  <option value="unemployed">Unemployed</option><option value="entrepreneur">Entrepreneur</option>
                  <option value="artisan">Artisan/Craftsperson</option><option value="homemaker">Homemaker</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Social Category</label>
                <select value={form.social_category} onChange={update('social_category')} className="w-full glass-input px-4 py-2.5 text-sm text-white bg-dark-900/60">
                  <option value="">Select</option>
                  <option value="general">General</option><option value="obc">OBC</option>
                  <option value="sc">SC</option><option value="st">ST</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-dark-400 mb-1 block">Area</label>
                  <select value={form.is_rural} onChange={update('is_rural')} className="w-full glass-input px-4 py-2.5 text-sm text-white bg-dark-900/60">
                    <option value="">Select</option><option value="true">Rural</option><option value="false">Urban</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-dark-400 mb-1 block">BPL?</label>
                  <select value={form.is_bpl} onChange={update('is_bpl')} className="w-full glass-input px-4 py-2.5 text-sm text-white bg-dark-900/60">
                    <option value="">Select</option><option value="true">Yes</option><option value="false">No</option>
                  </select>
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full btn-primary !py-3 flex items-center justify-center gap-2 mt-2">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                {loading ? 'Checking...' : 'Check Eligibility'}
              </button>
            </form>
          </div>

          {/* Results */}
          <div className="space-y-4">
            {!results && !loading && (
              <div className="glass-card p-16 rounded-2xl text-center animate-fade-in">
                <Sparkles className="w-12 h-12 mx-auto mb-4 text-dark-600" />
                <p className="text-dark-400">Fill the form and click "Check Eligibility" to see your results</p>
              </div>
            )}
            {results && (
              <>
                <div className="glass-card p-5 rounded-2xl animate-slide-up flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-emerald-400">{results.eligible?.length || 0}</div>
                      <div className="text-xs text-dark-400">Eligible</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-amber-400">{results.partially_eligible?.length || 0}</div>
                      <div className="text-xs text-dark-400">Partial</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-rose-400">{results.not_eligible?.length || 0}</div>
                      <div className="text-xs text-dark-400">Not Eligible</div>
                    </div>
                  </div>
                  <div className="text-xs text-dark-400">Profile: {Math.round((results.profile_completeness || 0) * 100)}% complete</div>
                </div>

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
