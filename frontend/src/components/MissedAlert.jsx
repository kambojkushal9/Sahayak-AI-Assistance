import { AlertTriangle, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function MissedAlert({ missed, language = 'en' }) {
  const [expanded, setExpanded] = useState(false);
  if (!missed || missed.length === 0) return null;

  return (
    <div className="glass-card p-4 rounded-2xl border border-accent-amber/15 cursor-pointer"
      onClick={() => setExpanded(!expanded)}>
      <div className="flex items-center gap-2 mb-1">
        <div className="w-8 h-8 rounded-lg bg-accent-amber/12 flex items-center justify-center animate-pulse-soft">
          <AlertTriangle className="w-4 h-4 text-accent-amber" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold text-accent-amber">
            {language === 'hi' ? `${missed.length} और योजनाएँ छूट रही हैं!` : `${missed.length} more scheme(s) you might qualify for!`}
          </p>
          <p className="text-[10px] text-grey-600">{expanded ? 'Click to collapse' : 'Click to see details'}</p>
        </div>
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="mt-3 space-y-2">
            {missed.map((m) => (
              <div key={m.scheme_id} className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                <p className="text-xs font-medium text-white mb-1">{m.scheme_name}</p>
                {m.potential_benefit && <p className="text-[10px] text-accent-emerald mb-1">💰 {m.potential_benefit}</p>}
                {m.reason && (
                  <p className="text-[10px] text-grey-500 flex items-start gap-1">
                    <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0 text-accent-amber" />{m.reason}
                  </p>
                )}
                {m.missing_fields?.length > 0 && (
                  <p className="text-[10px] text-grey-600 mt-1">Missing: {m.missing_fields.join(', ')}</p>
                )}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
