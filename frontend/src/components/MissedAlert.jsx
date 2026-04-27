import { AlertTriangle, ChevronRight } from 'lucide-react';
import { useState } from 'react';

export default function MissedAlert({ missed, language = 'en' }) {
  const [expanded, setExpanded] = useState(false);
  if (!missed || missed.length === 0) return null;

  return (
    <div className="glass-card p-4 rounded-2xl animate-fade-in border border-amber-500/20 cursor-pointer"
      onClick={() => setExpanded(!expanded)}>
      <div className="flex items-center gap-2 mb-1">
        <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center animate-pulse">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold text-amber-400">
            {language === 'hi'
              ? `${missed.length} और योजनाएँ छूट रही हैं!`
              : `${missed.length} more scheme(s) you might qualify for!`}
          </p>
          <p className="text-[10px] text-dark-400">{expanded ? 'Click to collapse' : 'Click to see details'}</p>
        </div>
      </div>
      {expanded && (
        <div className="mt-3 space-y-2 animate-slide-up">
          {missed.map((m) => (
            <div key={m.scheme_id} className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
              <p className="text-xs font-medium text-white mb-1">{m.scheme_name}</p>
              {m.potential_benefit && (
                <p className="text-[10px] text-emerald-400 mb-1">💰 {m.potential_benefit}</p>
              )}
              {m.reason && (
                <p className="text-[10px] text-dark-400 flex items-start gap-1">
                  <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0 text-amber-400" />
                  {m.reason}
                </p>
              )}
              {m.missing_fields?.length > 0 && (
                <p className="text-[10px] text-dark-500 mt-1">
                  Missing: {m.missing_fields.join(', ')}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
