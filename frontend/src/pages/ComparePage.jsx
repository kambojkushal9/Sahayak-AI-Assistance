import { motion } from 'framer-motion';
import { ArrowLeftRight } from 'lucide-react';
import SchemeCompare from '../components/SchemeCompare';
import { useScrollReveal } from '../hooks/useAnimations';

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal(0.15);
  return (
    <div ref={ref}
      className={`transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'} ${className}`}
      style={{ transitionDelay: `${delay}ms`, transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>{children}</div>
  );
}

export default function ComparePage() {
  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-xs text-accent-violet tracking-[0.15em] uppercase mb-6">
            <ArrowLeftRight className="w-3 h-3" /> Scheme Comparison
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold text-white mb-5 tracking-tight">
            Compare <span className="gradient-text-warm">Schemes</span>
          </h1>
          <p className="text-grey-500 max-w-lg mx-auto text-lg">
            Select up to 4 schemes and compare them side-by-side on eligibility, benefits, and more.
          </p>
        </motion.div>

        <RevealSection delay={200}>
          <SchemeCompare />
        </RevealSection>
      </div>
    </div>
  );
}
