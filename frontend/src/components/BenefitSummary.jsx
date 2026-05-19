import { TrendingUp, IndianRupee } from 'lucide-react';

export default function BenefitSummary({ summary, language = 'en' }) {
  if (!summary || summary.total_1yr === 0) return null;

  return (
    <div className="glass-card p-5 rounded-2xl border border-accent-emerald/15">
      <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2 tracking-tight">
        <TrendingUp className="w-4 h-4 text-accent-emerald" />
        {language === 'hi' ? 'अनुमानित लाभ' : 'Estimated Benefits'}
      </h3>
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: '1 Year', labelHi: '1 वर्ष', value: summary.total_1yr },
          { label: '3 Years', labelHi: '3 वर्ष', value: summary.total_3yr },
          { label: '5 Years', labelHi: '5 वर्ष', value: summary.total_5yr },
        ].map((p) => (
          <div key={p.label} className="text-center p-3 rounded-xl bg-accent-emerald/[0.06] border border-accent-emerald/10">
            <div className="text-xs text-grey-500 mb-1">{language === 'hi' ? p.labelHi : p.label}</div>
            <div className="text-sm font-bold text-accent-emerald flex items-center justify-center gap-0.5 font-mono">
              <IndianRupee className="w-3 h-3" />
              {p.value >= 100000 ? `${(p.value / 100000).toFixed(1)}L` : p.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>
      {summary.scheme_benefits?.filter(b => b.benefit_amount > 0).length > 0 && (
        <div className="space-y-1.5 pt-3 border-t border-white/[0.04]">
          {summary.scheme_benefits.filter(b => b.benefit_amount > 0).slice(0, 4).map((b) => (
            <div key={b.scheme_id} className="flex items-center justify-between text-xs">
              <span className="text-grey-500 truncate flex-1 mr-2">{b.scheme_name}</span>
              <span className="text-accent-emerald font-medium whitespace-nowrap font-mono">
                ₹{b.benefit_amount.toLocaleString()} / {b.benefit_type}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
