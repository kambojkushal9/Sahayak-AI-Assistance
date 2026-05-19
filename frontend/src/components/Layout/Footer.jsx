import { Link } from 'react-router-dom';
import { Sparkles, MessageSquare, Briefcase, FileText, MapPin, Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.04] py-12 px-4 mt-8">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold gradient-text">Sahayak AI</span>
            </div>
            <p className="text-xs text-grey-600 leading-relaxed">
              AI-Powered Career & Opportunity Intelligence Platform. Discover government schemes, find AI-matched jobs, and build your career.
            </p>
          </div>

          {/* Platform */}
          <div>
            <h4 className="text-xs font-semibold text-grey-400 uppercase tracking-[0.15em] mb-3">Platform</h4>
            <div className="space-y-2">
              {[
                { to: '/chat', label: 'AI Chat', icon: MessageSquare },
                { to: '/jobs', label: 'Job Search', icon: Briefcase },
                { to: '/resume', label: 'Resume Analyzer', icon: FileText },
                { to: '/map', label: 'Opportunity Map', icon: MapPin },
              ].map(link => (
                <Link key={link.to} to={link.to}
                  className="flex items-center gap-2 text-xs text-grey-600 hover:text-grey-300 transition-colors">
                  <link.icon className="w-3 h-3" />
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Resources */}
          <div>
            <h4 className="text-xs font-semibold text-grey-400 uppercase tracking-[0.15em] mb-3">Resources</h4>
            <div className="space-y-2">
              {[
                { to: '/schemes', label: 'Government Schemes', icon: Shield },
                { to: '/check', label: 'Eligibility Check' },
                { to: '/career', label: 'Career Intelligence' },
                { to: '/dashboard', label: 'Dashboard' },
              ].map(link => (
                <Link key={link.to} to={link.to}
                  className="flex items-center gap-2 text-xs text-grey-600 hover:text-grey-300 transition-colors">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Tech */}
          <div>
            <h4 className="text-xs font-semibold text-grey-400 uppercase tracking-[0.15em] mb-3">Powered By</h4>
            <div className="flex flex-wrap gap-1.5">
              {['Llama 3', 'LangChain', 'FAISS', 'FastAPI', 'React', 'Leaflet'].map(tech => (
                <span key={tech} className="px-2 py-1 rounded-md bg-white/[0.03] border border-white/[0.05] text-[10px] text-grey-600">{tech}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04] pt-6 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-[11px] text-grey-700">
            Data sourced from official government portals • Not affiliated with Government of India
          </p>
          <p className="text-[11px] text-grey-700">
            © 2026 Sahayak AI — Career + Opportunity Intelligence Platform
          </p>
        </div>
      </div>
    </footer>
  );
}
