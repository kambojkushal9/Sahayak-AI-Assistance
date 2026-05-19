import { ClipboardList, ExternalLink, Clock, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ActionPlan({ plans, language = 'en' }) {
  const [openIdx, setOpenIdx] = useState(0);
  if (!plans || plans.length === 0) return null;

  return (
    <div className="glass-card p-5 rounded-2xl">
      <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2 tracking-tight">
        <ClipboardList className="w-4 h-4 text-primary-400" />
        {language === 'hi' ? 'कार्य योजना' : 'Action Plans'}
      </h3>
      <div className="space-y-2">
        {plans.map((plan, idx) => (
          <div key={plan.scheme_id} className="rounded-xl bg-white/[0.02] border border-white/[0.04] overflow-hidden">
            <button onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
              className="w-full flex items-center justify-between p-3 text-left hover:bg-white/[0.02] transition-colors duration-300">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-white truncate">{plan.scheme_name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="flex items-center gap-1 text-[10px] text-grey-500">
                    <Clock className="w-3 h-3" /> {plan.time_estimate}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-medium ${
                    plan.priority === 'high' ? 'bg-accent-emerald/12 text-accent-emerald' :
                    plan.priority === 'low' ? 'bg-grey-800/50 text-grey-500' :
                    'bg-primary-400/12 text-primary-400'
                  }`}>{plan.priority}</span>
                </div>
              </div>
              <ChevronDown className={`w-4 h-4 text-grey-500 transition-transform duration-300 ${openIdx === idx ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {openIdx === idx && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="px-3 pb-3 space-y-2">
                  <div className="space-y-1.5">
                    {plan.steps?.map((step, i) => (
                      <p key={i} className="text-[11px] text-grey-400 flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-primary-400/12 text-primary-400 flex items-center justify-center flex-shrink-0 text-[9px] font-bold mt-0.5">
                          {i + 1}
                        </span>
                        {step}
                      </p>
                    ))}
                  </div>
                  {plan.documents?.length > 0 && (
                    <div className="pt-2 border-t border-white/[0.04]">
                      <p className="text-[10px] text-grey-500 mb-1 font-medium">Documents Needed:</p>
                      <div className="flex flex-wrap gap-1">
                        {plan.documents.map((d, i) => (
                          <span key={i} className="px-2 py-0.5 rounded-lg text-[9px] bg-white/[0.03] text-grey-400 border border-white/[0.04]">{d}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {plan.official_url && (
                    <a href={plan.official_url} target="_blank" rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] text-primary-400 hover:text-primary-300 mt-1 transition-colors">
                      <ExternalLink className="w-3 h-3" /> Official Website
                    </a>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}
