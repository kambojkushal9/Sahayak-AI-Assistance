import { ArrowLeftRight } from 'lucide-react';
import SchemeCompare from '../components/SchemeCompare';
import { useScrollReveal } from '../hooks/useAnimations';

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal(0.15);
  return (
    <div ref={ref} className={`transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}>{children}</div>
  );
}

export default function ComparePage() {
  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        <RevealSection className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-xs text-accent-violet mb-4">
            <ArrowLeftRight className="w-3 h-3" /> SCHEME COMPARISON
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">
            Compare <span className="gradient-text-warm">Schemes</span>
          </h1>
          <p className="text-dark-400 max-w-lg mx-auto">
            Select up to 4 schemes and compare them side-by-side on eligibility, benefits, and more.
          </p>
        </RevealSection>

        <RevealSection delay={200}>
          <SchemeCompare />
        </RevealSection>
      </div>
    </div>
  );
}
