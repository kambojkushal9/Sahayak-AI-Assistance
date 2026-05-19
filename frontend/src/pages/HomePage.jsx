import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageSquare, Shield, Search, Sparkles, ArrowRight, Users, FileText, Globe, Zap, Brain, CheckCircle2, ChevronRight, Briefcase, Compass, MapPin, Map } from 'lucide-react';
import { useScrollReveal, useCountUp, useParallax, useTilt } from '../hooks/useAnimations';
import Footer from '../components/Layout/Footer';

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal(0.1);
  return (
    <div ref={ref}
      className={`transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-16'} ${className}`}
      style={{ transitionDelay: `${delay}ms`, transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {children}
    </div>
  );
}

function StatCard({ icon: Icon, value, label, suffix = '' }) {
  const [ref, count] = useCountUp(value, 2200);
  return (
    <div ref={ref} className="glass-card p-8 text-center card-hover group relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary-500/[0.03] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
      <div className="relative">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary-400/15 to-accent-cyan/10 flex items-center justify-center group-hover:scale-110 transition-all duration-500">
          <Icon className="w-6 h-6 text-primary-400" />
        </div>
        <div className="text-4xl font-bold gradient-text font-mono tracking-tight">{count}{suffix}</div>
        <div className="text-grey-500 text-sm mt-2 tracking-wide">{label}</div>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc, color, delay }) {
  const [ref, visible] = useScrollReveal(0.08);
  const tiltRef = useTilt(6);

  return (
    <div ref={ref}
      className={`transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}
      style={{ transitionDelay: `${delay}ms`, transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>
      <div ref={tiltRef}
        className="glass-card p-8 group relative overflow-hidden cursor-default h-full"
        style={{ transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }}>
        <div className="absolute inset-0 bg-gradient-to-br from-primary-400/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <div className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center mb-6 group-hover:scale-110 transition-all duration-500 shadow-lg`}>
          <Icon className="w-7 h-7 text-white" />
        </div>
        <h3 className="relative text-lg font-semibold text-white mb-3 tracking-tight">{title}</h3>
        <p className="relative text-grey-500 text-sm leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function StepCard({ number, title, desc, delay }) {
  const [ref, visible] = useScrollReveal(0.1);
  return (
    <div ref={ref}
      className={`relative flex items-start gap-6 transition-all duration-700 ${visible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-12'}`}
      style={{ transitionDelay: `${delay}ms`, transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>
      <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-violet flex items-center justify-center text-white font-bold text-lg shadow-lg glow-blue">
        {number}
      </div>
      <div className="pt-1">
        <h4 className="text-white font-semibold text-lg mb-2 tracking-tight">{title}</h4>
        <p className="text-grey-500 text-sm leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

export default function HomePage() {
  const parallaxOffset = useParallax(0.3);

  return (
    <div className="relative overflow-hidden">
      {/* ═══ HERO ═══ */}
      <section className="relative min-h-screen flex items-center justify-center px-4 pt-20">
        <div className="relative max-w-5xl mx-auto text-center" style={{ transform: `translateY(${parallaxOffset * -0.15}px)` }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-sm text-primary-400 mb-8"
          >
            <Sparkles className="w-4 h-4" />
            <span className="tracking-wide">AI-Powered Career + Opportunity Platform</span>
            <ChevronRight className="w-4 h-4" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0)' }}
            transition={{ duration: 1, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="text-5xl sm:text-6xl lg:text-8xl font-bold leading-[1.05] mb-8 tracking-tight"
          >
            <span className="text-white">Find Your</span>
            <br />
            <span className="gradient-text">Career Path</span>
            <br />
            <span className="text-grey-300">& Opportunities</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="text-lg sm:text-xl text-grey-500 max-w-2xl mx-auto mb-12 leading-relaxed"
          >
            Discover government schemes, find AI-matched jobs, analyze your resume,
            and get personalized career guidance — all in one intelligent platform.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.9 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link to="/chat" className="btn-primary text-base !px-10 !py-4 flex items-center gap-3 group">
              <MessageSquare className="w-5 h-5" />
              Start AI Chat
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" />
            </Link>
            <Link to="/jobs" className="btn-ghost text-base !px-10 !py-4 flex items-center gap-3">
              <Briefcase className="w-5 h-5" />
              Find Jobs
            </Link>
          </motion.div>

          {/* Floating cards */}
          <div className="hidden lg:block">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 1, delay: 1.2 }}
              className="absolute -left-10 top-1/3 glass-card p-4 animate-float"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-emerald/15 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-accent-emerald" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-white">PM Kisan</div>
                  <div className="text-xs text-accent-emerald">Eligible ✓</div>
                </div>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 1, delay: 1.4 }}
              className="absolute -right-10 top-1/2 glass-card p-4 animate-float-slow"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-amber/15 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-accent-amber" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-white">Ayushman</div>
                  <div className="text-xs text-accent-amber">Checking...</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 1 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <div className="w-6 h-10 rounded-full border-2 border-white/10 flex justify-center pt-2">
            <div className="w-1 h-3 rounded-full bg-primary-400/60 animate-pulse-soft" />
          </div>
        </motion.div>
      </section>

      {/* ═══ STATS ═══ */}
      <section className="relative py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <RevealSection>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={FileText} value={20} label="Government Schemes" suffix="+" />
              <StatCard icon={Briefcase} value={500} label="Job Listings" suffix="+" />
              <StatCard icon={Globe} value={36} label="States & UTs" />
              <StatCard icon={Brain} value={95} label="AI Accuracy" suffix="%" />
            </div>
          </RevealSection>
        </div>
      </section>

      {/* ═══ FEATURES ═══ */}
      <section className="relative py-28 px-4">
        <div className="max-w-6xl mx-auto">
          <RevealSection className="text-center mb-20">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-xs text-accent-cyan tracking-[0.15em] uppercase mb-6">
              Powerful Features
            </div>
            <h2 className="text-4xl sm:text-6xl font-bold text-white mb-5 tracking-tight">
              Everything You <span className="gradient-text">Need</span>
            </h2>
            <p className="text-grey-500 max-w-xl mx-auto text-lg">AI-powered career guidance, scheme matching, and resume intelligence</p>
          </RevealSection>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            <FeatureCard icon={Brain} title="Conversational AI" desc="Chat naturally with our AI assistant. It asks smart follow-up questions to understand your profile completely." color="from-primary-500 to-primary-600" delay={0} />
            <FeatureCard icon={Briefcase} title="Job Matching" desc="AI finds off-campus jobs that match your skills and profile. See match scores and apply directly." color="from-accent-cyan/80 to-blue-500" delay={100} />
            <FeatureCard icon={FileText} title="Resume Analyzer" desc="Upload your PDF resume for AI-powered analysis. Detect skills, get improvement suggestions, and career guidance." color="from-accent-emerald/80 to-green-500" delay={200} />
            <FeatureCard icon={Compass} title="Career Intelligence" desc="Combined job + scheme recommendations with skill gap analysis and personalized learning roadmaps." color="from-accent-amber/80 to-orange-500" delay={300} />
            <FeatureCard icon={Shield} title="Eligibility Engine" desc="Hybrid rule-based + AI scoring gives you precise eligibility status with confidence percentages." color="from-accent-rose/80 to-pink-500" delay={400} />
            <FeatureCard icon={Zap} title="Life Impact Simulator" desc="Project financial benefits over time. See how schemes and jobs combined can transform your future." color="from-accent-violet/80 to-purple-500" delay={500} />
          </div>
        </div>
      </section>

      {/* ═══ HOW IT WORKS ═══ */}
      <section className="relative py-28 px-4">
        <div className="max-w-4xl mx-auto">
          <RevealSection className="text-center mb-20">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-xs text-accent-emerald tracking-[0.15em] uppercase mb-6">
              Simple Process
            </div>
            <h2 className="text-4xl sm:text-6xl font-bold text-white mb-5 tracking-tight">
              How It <span className="gradient-text-warm">Works</span>
            </h2>
          </RevealSection>

          <div className="space-y-10">
            <StepCard number="1" title="Start a Conversation" desc="Open the AI chat or use the Quick Check form. Our assistant greets you and begins understanding your needs." delay={0} />
            <StepCard number="2" title="Share Your Profile" desc="Answer simple questions about your age, income, state, occupation, and category. The AI extracts info automatically." delay={150} />
            <StepCard number="3" title="AI Searches & Matches" desc="Our RAG engine searches through 20+ schemes, ranks them by relevance, and runs eligibility checks against your profile." delay={300} />
            <StepCard number="4" title="Get Detailed Results" desc="See eligible schemes with confidence scores, required documents, benefits, and step-by-step application instructions." delay={450} />
          </div>
        </div>
      </section>

      {/* ═══ OPPORTUNITY MAP SHOWCASE ═══ */}
      <section className="relative py-28 px-4">
        <div className="max-w-5xl mx-auto">
          <RevealSection className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-xs text-accent-violet tracking-[0.15em] uppercase mb-6">
              Interactive Map
            </div>
            <h2 className="text-4xl sm:text-6xl font-bold text-white mb-5 tracking-tight">
              Your <span className="gradient-text">Opportunity Map</span>
            </h2>
            <p className="text-grey-500 max-w-xl mx-auto text-lg">See jobs, schemes, colleges, and skill centers near you on an interactive map</p>
          </RevealSection>

          <RevealSection delay={200}>
            <div className="glass-card p-8 rounded-2xl relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-violet/[0.04] to-primary-500/[0.02]" />
              <div className="relative grid md:grid-cols-4 gap-6">
                {[
                  { icon: Briefcase, label: 'Jobs', count: '500+', color: '#2997ff', desc: 'AI-matched opportunities' },
                  { icon: Shield, label: 'Schemes', count: '20+', color: '#30d158', desc: 'Government programs' },
                  { icon: Globe, label: 'Colleges', count: '15+', color: '#ffd60a', desc: 'Top institutions' },
                  { icon: Zap, label: 'Skill Centers', count: '12+', color: '#bf5af2', desc: 'Training programs' },
                ].map((item, i) => (
                  <div key={i} className="text-center">
                    <div className="w-14 h-14 mx-auto mb-3 rounded-2xl flex items-center justify-center"
                      style={{ backgroundColor: `${item.color}15` }}>
                      <item.icon className="w-6 h-6" style={{ color: item.color }} />
                    </div>
                    <div className="text-2xl font-bold font-mono text-white">{item.count}</div>
                    <div className="text-sm font-medium text-grey-300 mt-0.5">{item.label}</div>
                    <div className="text-xs text-grey-600 mt-0.5">{item.desc}</div>
                  </div>
                ))}
              </div>
              <div className="relative mt-8 text-center">
                <Link to="/map" className="btn-primary text-base !px-10 !py-4 inline-flex items-center gap-3 group">
                  <MapPin className="w-5 h-5" />
                  Explore Opportunity Map
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" />
                </Link>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* ═══ CTA ═══ */}
      <section className="relative py-28 px-4">
        <RevealSection>
          <div className="max-w-4xl mx-auto glass-card p-16 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary-500/[0.06] to-accent-cyan/[0.03]" />
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/[0.04] rounded-full blur-3xl" />
            <div className="relative">
              <h2 className="text-3xl sm:text-5xl font-bold text-white mb-5 tracking-tight">
                Ready to Build Your <span className="gradient-text">Future?</span>
              </h2>
              <p className="text-grey-500 max-w-lg mx-auto mb-10 text-lg">
                Discover schemes you're eligible for, find AI-matched jobs, and get personalized career guidance.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link to="/chat" className="btn-primary text-lg !px-12 !py-5 inline-flex items-center gap-3 group">
                  <MessageSquare className="w-5 h-5" />
                  Talk to Sahayak AI
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" />
                </Link>
                <Link to="/resume" className="btn-ghost text-lg !px-8 !py-5 inline-flex items-center gap-3">
                  <FileText className="w-5 h-5" />
                  Analyze Resume
                </Link>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* ═══ FOOTER ═══ */}
      <Footer />
    </div>
  );
}
