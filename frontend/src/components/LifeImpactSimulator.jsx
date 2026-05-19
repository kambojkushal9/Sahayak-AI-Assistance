import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calculator, TrendingUp, Plus, IndianRupee, ChevronDown, ChevronUp, Briefcase, Shield } from 'lucide-react';
import { useCountUp } from '../hooks/useAnimations';

function AnimatedAmount({ amount }) {
  const [ref, count] = useCountUp(amount, 1800);
  return <span ref={ref} className="font-mono">₹{count.toLocaleString()}</span>;
}

function ImpactBar({ label, amount, maxAmount, color, icon: Icon }) {
  const pct = maxAmount > 0 ? Math.min((amount / maxAmount) * 100, 100) : 0;
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.01] border border-white/[0.04]">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${color}15` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-grey-300">{label}</span>
          <span className="text-xs font-bold font-mono" style={{ color }}>₹{(amount / 100000).toFixed(1)}L</span>
        </div>
        <div className="h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${color}44, ${color})` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function LifeImpactSimulator({ schemes = [], benefitSummary = null, careerImpact = null }) {
  const [years, setYears] = useState(5);
  const [expanded, setExpanded] = useState(false);

  const projections = useMemo(() => {
    if (benefitSummary) {
      const yearly = benefitSummary.total_1yr || 0;
      return {
        yearly,
        total: yearly * years,
        schemes: (benefitSummary.scheme_benefits || []).map(b => ({
          name: b.scheme_name,
          amount: b.benefit_amount,
          type: b.benefit_type,
          projected: b.benefit_type === 'monthly' ? b.benefit_amount * 12 * years :
                     b.benefit_type === 'yearly' ? b.benefit_amount * years :
                     b.benefit_amount,
        })),
      };
    }
    return { yearly: 0, total: 0, schemes: [] };
  }, [benefitSummary, years]);

  // Career impact projections (salary + schemes combined)
  const combinedImpact = useMemo(() => {
    if (!careerImpact) return null;
    const yearKey = years <= 1 ? 'year_1' : years <= 3 ? 'year_3' : 'year_5';
    return {
      salary: careerImpact.salary?.[yearKey] || 0,
      salaryMonthly: careerImpact.salary?.monthly || 0,
      schemeBenefit: careerImpact.schemes?.[yearKey] || 0,
      combined: careerImpact.combined?.[yearKey] || 0,
      summary: careerImpact.summary || '',
    };
  }, [careerImpact, years]);

  if (!benefitSummary && schemes.length === 0 && !careerImpact) return null;

  const totalAmount = combinedImpact
    ? combinedImpact.combined
    : projections.total;

  const maxBar = Math.max(
    combinedImpact?.salary || 0,
    combinedImpact?.schemeBenefit || 0,
    projections.total || 0,
    1
  );

  return (
    <div className="glass-card p-6 rounded-2xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-amber/20 to-orange-500/10 flex items-center justify-center">
            <Calculator className="w-5 h-5 text-accent-amber" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Life Impact Calculator</h3>
            <p className="text-xs text-grey-500">
              {careerImpact ? 'Career earnings + scheme benefits' : 'Projected financial benefits'}
            </p>
          </div>
        </div>
        <button onClick={() => setExpanded(!expanded)} className="p-2 text-grey-500 hover:text-white transition-colors">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Year selector */}
      <div className="flex items-center gap-2 mb-5">
        {[1, 3, 5, 10].map(y => (
          <button
            key={y}
            onClick={() => setYears(y)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-300 ${
              years === y
                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/20'
                : 'text-grey-500 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            {y} {y === 1 ? 'Year' : 'Years'}
          </button>
        ))}
      </div>

      {/* Total projection */}
      <motion.div
        key={years}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-5 rounded-xl bg-gradient-to-br from-accent-amber/[0.06] to-orange-500/[0.03] border border-accent-amber/10 mb-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-grey-500 mb-1">
              {careerImpact ? 'Total career + scheme impact' : 'Total projected benefit'} over {years} year{years > 1 ? 's' : ''}
            </p>
            <p className="text-3xl font-bold text-accent-amber">
              <AnimatedAmount amount={totalAmount} />
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-accent-amber/10 flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-accent-amber" />
          </div>
        </div>

        {/* Summary line */}
        <div className="mt-3 pt-3 border-t border-accent-amber/10">
          {combinedImpact ? (
            <div className="flex items-center gap-4 text-xs text-grey-400">
              <span className="flex items-center gap-1"><Briefcase className="w-3 h-3 text-accent-cyan" /> ₹{(combinedImpact.salaryMonthly / 1000).toFixed(0)}K/mo salary</span>
              <span className="flex items-center gap-1"><Shield className="w-3 h-3 text-accent-emerald" /> ₹{projections.yearly.toLocaleString()}/yr schemes</span>
            </div>
          ) : projections.yearly > 0 ? (
            <div className="flex items-center gap-2">
              <IndianRupee className="w-3.5 h-3.5 text-grey-500" />
              <span className="text-xs text-grey-400">₹{projections.yearly.toLocaleString()}/year from {projections.schemes.length} scheme(s)</span>
            </div>
          ) : null}
        </div>
      </motion.div>

      {/* Career Impact Bars */}
      {combinedImpact && (
        <div className="space-y-2 mb-4">
          <ImpactBar label="Job Earnings" amount={combinedImpact.salary} maxAmount={maxBar} color="#2997ff" icon={Briefcase} />
          <ImpactBar label="Scheme Benefits" amount={combinedImpact.schemeBenefit} maxAmount={maxBar} color="#30d158" icon={Shield} />
        </div>
      )}

      {/* Scheme breakdown */}
      {expanded && projections.schemes.length > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="space-y-2"
        >
          <p className="text-[10px] uppercase tracking-wider text-grey-600 mb-1">Scheme Breakdown</p>
          {projections.schemes.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-white/[0.04]"
            >
              <div className="flex items-center gap-3">
                <Plus className="w-3.5 h-3.5 text-accent-emerald" />
                <div>
                  <p className="text-xs font-medium text-white">{s.name}</p>
                  <p className="text-[10px] text-grey-600">₹{s.amount?.toLocaleString()} / {s.type}</p>
                </div>
              </div>
              <span className="text-xs font-medium text-accent-emerald font-mono">
                ₹{s.projected?.toLocaleString()}
              </span>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Summary text */}
      {combinedImpact?.summary && (
        <div className="mt-4 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
          <p className="text-xs text-grey-400 leading-relaxed">{combinedImpact.summary}</p>
        </div>
      )}
    </div>
  );
}
