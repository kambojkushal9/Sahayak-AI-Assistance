import { Link } from 'react-router-dom';
import { MessageSquare, Shield, Search, Sparkles, ArrowRight, Users, FileText, Globe, Zap, Brain, CheckCircle2, ChevronRight } from 'lucide-react';
import { useScrollReveal, useCountUp, useParallax } from '../hooks/useAnimations';

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal(0.15);
  return (
    <div ref={ref} className={`transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

function StatCard({ icon: Icon, value, label, suffix = '' }) {
  const [ref, count] = useCountUp(value, 2000);
  return (
    <div ref={ref} className="glass-card p-6 text-center card-hover group">
      <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-cyan/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
        <Icon className="w-6 h-6 text-primary-400" />
      </div>
      <div className="text-3xl font-bold gradient-text">{count}{suffix}</div>
      <div className="text-dark-400 text-sm mt-1">{label}</div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc, color, delay }) {
  const [ref, visible] = useScrollReveal(0.1);
  return (
    <div ref={ref} className={`glass-card p-7 card-hover group transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
      style={{ transitionDelay: `${delay}ms` }}>
      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center mb-5 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg`}>
        <Icon className="w-7 h-7 text-white" />
      </div>
      <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
      <p className="text-dark-400 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}

function StepCard({ number, title, desc, delay }) {
  const [ref, visible] = useScrollReveal(0.1);
  return (
    <div ref={ref} className={`relative flex items-start gap-5 transition-all duration-700 ${visible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}
      style={{ transitionDelay: `${delay}ms` }}>
      <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-violet flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-primary-500/30">
        {number}
      </div>
      <div>
        <h4 className="text-white font-semibold text-lg mb-1">{title}</h4>
        <p className="text-dark-400 text-sm leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

export default function HomePage() {
  const parallaxOffset = useParallax(0.3);

  return (
    <div className="relative overflow-hidden">
      {/* Ambient background effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary-500/[0.07] rounded-full blur-[120px] animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-accent-cyan/[0.05] rounded-full blur-[100px] animate-pulse-slow" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] bg-accent-violet/[0.04] rounded-full blur-[80px] animate-pulse-slow" style={{ animationDelay: '4s' }} />
      </div>

      {/* HERO SECTION */}
      <section className="relative min-h-screen flex items-center justify-center px-4 pt-20">
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="relative max-w-5xl mx-auto text-center" style={{ transform: `translateY(${parallaxOffset * -0.2}px)` }}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-primary-300 mb-8 animate-fade-in">
            <Sparkles className="w-4 h-4" />
            <span>AI-Powered Government Scheme Finder</span>
            <ChevronRight className="w-4 h-4" />
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.1] mb-6 animate-slide-up">
            <span className="text-white">Find Your</span>
            <br />
            <span className="gradient-text">Government</span>
            <br />
            <span className="text-white">Scheme Eligibility</span>
          </h1>

          <p className="text-lg sm:text-xl text-dark-400 max-w-2xl mx-auto mb-10 animate-slide-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            Discover 20+ Indian government schemes tailored to your profile.
            Our AI assistant checks your eligibility instantly and explains every detail.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: '0.4s' }}>
            <Link to="/chat" className="btn-primary text-lg !px-8 !py-4 flex items-center gap-2 group">
              <MessageSquare className="w-5 h-5" />
              Start AI Chat
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/check" className="btn-ghost text-lg !px-8 !py-4 flex items-center gap-2">
              <Zap className="w-5 h-5" />
              Quick Eligibility Check
            </Link>
          </div>

          {/* Floating cards */}
          <div className="hidden lg:block">
            <div className="absolute -left-10 top-1/3 glass-card p-4 animate-float" style={{ animationDelay: '0s' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-white">PM Kisan</div>
                  <div className="text-xs text-emerald-400">Eligible ✓</div>
                </div>
              </div>
            </div>
            <div className="absolute -right-10 top-1/2 glass-card p-4 animate-float" style={{ animationDelay: '2s' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-amber-400" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-white">Ayushman</div>
                  <div className="text-xs text-amber-400">Checking...</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce-slow">
          <div className="w-6 h-10 rounded-full border-2 border-white/20 flex justify-center pt-2">
            <div className="w-1.5 h-3 rounded-full bg-primary-400 animate-pulse" />
          </div>
        </div>
      </section>

      {/* STATS SECTION */}
      <section className="relative py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <RevealSection>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={FileText} value={20} label="Government Schemes" suffix="+" />
              <StatCard icon={Users} value={100} label="Crore+ Beneficiaries" suffix="+" />
              <StatCard icon={Globe} value={36} label="States & UTs" />
              <StatCard icon={Brain} value={95} label="AI Accuracy" suffix="%" />
            </div>
          </RevealSection>
        </div>
      </section>

      {/* FEATURES */}
      <section className="relative py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <RevealSection className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-xs text-accent-cyan mb-4">
              POWERFUL FEATURES
            </div>
            <h2 className="text-4xl sm:text-5xl font-bold text-white mb-4">
              Everything You <span className="gradient-text">Need</span>
            </h2>
            <p className="text-dark-400 max-w-xl mx-auto">Smart AI that understands your profile and finds the perfect schemes for you</p>
          </RevealSection>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard icon={Brain} title="Conversational AI" desc="Chat naturally with our AI assistant. It asks smart follow-up questions to understand your profile completely." color="from-primary-500 to-primary-600" delay={0} />
            <FeatureCard icon={Search} title="RAG-Powered Search" desc="Retrieval-Augmented Generation ensures accurate, hallucination-free results from verified government data." color="from-accent-cyan to-blue-500" delay={100} />
            <FeatureCard icon={Shield} title="Eligibility Engine" desc="Hybrid rule-based + AI scoring gives you precise eligibility status with confidence percentages." color="from-accent-emerald to-green-500" delay={200} />
            <FeatureCard icon={FileText} title="Explainable Results" desc="Know exactly WHY you're eligible or not. See required documents, benefits, and application steps." color="from-accent-amber to-orange-500" delay={300} />
            <FeatureCard icon={Zap} title="Quick Form Mode" desc="Skip the chat — fill a quick form and instantly see all schemes you qualify for." color="from-accent-rose to-pink-500" delay={400} />
            <FeatureCard icon={Globe} title="20+ Schemes" desc="Coverage across agriculture, housing, health, education, entrepreneurship, insurance and more." color="from-accent-violet to-purple-500" delay={500} />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="relative py-24 px-4">
        <div className="max-w-4xl mx-auto">
          <RevealSection className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-xs text-accent-emerald mb-4">
              SIMPLE PROCESS
            </div>
            <h2 className="text-4xl sm:text-5xl font-bold text-white mb-4">
              How It <span className="gradient-text-warm">Works</span>
            </h2>
          </RevealSection>

          <div className="space-y-8">
            <StepCard number="1" title="Start a Conversation" desc="Open the AI chat or use the Quick Check form. Our assistant greets you and begins understanding your needs." delay={0} />
            <StepCard number="2" title="Share Your Profile" desc="Answer simple questions about your age, income, state, occupation, and category. The AI extracts info automatically." delay={150} />
            <StepCard number="3" title="AI Searches & Matches" desc="Our RAG engine searches through 20+ schemes, ranks them by relevance, and runs eligibility checks against your profile." delay={300} />
            <StepCard number="4" title="Get Detailed Results" desc="See eligible schemes with confidence scores, required documents, benefits, and step-by-step application instructions." delay={450} />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-24 px-4">
        <RevealSection>
          <div className="max-w-4xl mx-auto glass-card p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 to-accent-cyan/10" />
            <div className="relative">
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Ready to Find Your <span className="gradient-text">Schemes?</span>
              </h2>
              <p className="text-dark-300 max-w-lg mx-auto mb-8">
                Join millions of Indians who are discovering government benefits they never knew they were eligible for.
              </p>
              <Link to="/chat" className="btn-primary text-lg !px-10 !py-4 inline-flex items-center gap-2 group">
                <MessageSquare className="w-5 h-5" />
                Talk to Sahayak AI
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-10 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary-400" />
            <span className="font-bold gradient-text">Sahayak</span>
            <span className="text-dark-500 text-sm">— AI Scheme Assistant</span>
          </div>
          <div className="text-dark-500 text-sm">
            Data sourced from official government portals • Not affiliated with Government of India
          </div>
        </div>
      </footer>
    </div>
  );
}
