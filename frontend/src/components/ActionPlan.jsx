import { ClipboardList, ExternalLink, Clock, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export default function ActionPlan({ plans, language = 'en' }) {
  const [openIdx, setOpenIdx] = useState(0);
  if (!plans || plans.length === 0) return null;

  return (
    <div className="glass-card p-5 rounded-2xl animate-fade-in">
      <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
        <ClipboardList className="w-4 h-4 text-primary-400" />
        {language === 'hi' ? 'कार्य योजना' : 'Action Plans'}
      </h3>
      <div className="space-y-2">
        {plans.map((plan, idx) => (
          <div key={plan.scheme_id} className="rounded-xl bg-white/[0.02] border border-white/5 overflow-hidden">
            <button onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
              className="w-full flex items-center justify-between p-3 text-left hover:bg-white/[0.02] transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-white truncate">{plan.scheme_name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="flex items-center gap-1 text-[10px] text-dark-400">
                    <Clock className="w-3 h-3" /> {plan.time_estimate}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-medium ${
                    plan.priority === 'high' ? 'bg-emerald-500/20 text-emerald-400' :
                    plan.priority === 'low' ? 'bg-dark-600/50 text-dark-400' :
                    'bg-primary-500/20 text-primary-400'
                  }`}>{plan.priority}</span>
                </div>
              </div>
              <ChevronDown className={`w-4 h-4 text-dark-400 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`} />
            </button>
            {openIdx === idx && (
              <div className="px-3 pb-3 space-y-2 animate-slide-up">
                <div className="space-y-1.5">
                  {plan.steps?.map((step, i) => (
                    <p key={i} className="text-[11px] text-dark-300 flex items-start gap-2">
                      <span className="w-4 h-4 rounded-full bg-primary-500/20 text-primary-400 flex items-center justify-center flex-shrink-0 text-[9px] font-bold mt-0.5">
                        {i + 1}
                      </span>
                      {step}
                    </p>
                  ))}
                </div>
                {plan.documents?.length > 0 && (
                  <div className="pt-2 border-t border-white/5">
                    <p className="text-[10px] text-dark-400 mb-1 font-medium">Documents Needed:</p>
                    <div className="flex flex-wrap gap-1">
                      {plan.documents.map((d, i) => (
                        <span key={i} className="px-2 py-0.5 rounded text-[9px] bg-white/5 text-dark-300">{d}</span>
                      ))}
                    </div>
                  </div>
                )}
                {plan.official_url && (
                  <a href={plan.official_url} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] text-primary-400 hover:text-primary-300 mt-1">
                    <ExternalLink className="w-3 h-3" /> Official Website
                  </a>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
