import { useState, useEffect } from 'react';
import { Search, Filter, ExternalLink, ChevronRight, FileText, Users, Tag } from 'lucide-react';
import { getSchemes, getCategories } from '../services/api';
import { useScrollReveal } from '../hooks/useAnimations';

const FALLBACK_SCHEMES = [
  { id: 'pm-kisan', name: 'PM Kisan Samman Nidhi', description: 'Rs 6000/year to farmer families', category: ['agriculture'], target_group: ['farmers'], status: 'active', official_url: 'https://pmkisan.gov.in', benefits: ['Rs 6000 per year'], ministry: 'Ministry of Agriculture' },
  { id: 'pmay-urban', name: 'PM Awas Yojana (Urban)', description: 'Affordable housing for urban poor', category: ['housing'], target_group: ['urban-poor'], status: 'active', official_url: 'https://pmaymis.gov.in', benefits: ['Interest subsidy'], ministry: 'Ministry of Housing' },
  { id: 'mgnrega', name: 'MGNREGA', description: '100 days guaranteed employment', category: ['employment'], target_group: ['rural-workers'], status: 'active', official_url: 'https://nrega.nic.in', benefits: ['100 days work'], ministry: 'Ministry of Rural Development' },
  { id: 'pmjay', name: 'Ayushman Bharat (PMJAY)', description: 'Rs 5 lakh health coverage', category: ['health'], target_group: ['low-income'], status: 'active', official_url: 'https://pmjay.gov.in', benefits: ['Rs 5L coverage'], ministry: 'Ministry of Health' },
  { id: 'pm-mudra', name: 'PM Mudra Yojana', description: 'Loans up to Rs 10 lakh for businesses', category: ['business', 'loans'], target_group: ['entrepreneurs'], status: 'active', official_url: 'https://mudra.org.in', benefits: ['Collateral-free loans'], ministry: 'Ministry of Finance' },
  { id: 'sukanya-samriddhi', name: 'Sukanya Samriddhi Yojana', description: 'Savings scheme for girl child', category: ['savings', 'women'], target_group: ['girl-child'], status: 'active', official_url: '#', benefits: ['8.2% interest'], ministry: 'Ministry of Finance' },
];

const categoryColors = {
  agriculture: 'from-emerald-500/20 to-green-500/20 text-emerald-400 border-emerald-500/20',
  health: 'from-rose-500/20 to-pink-500/20 text-rose-400 border-rose-500/20',
  housing: 'from-amber-500/20 to-orange-500/20 text-amber-400 border-amber-500/20',
  employment: 'from-blue-500/20 to-cyan-500/20 text-blue-400 border-blue-500/20',
  business: 'from-violet-500/20 to-purple-500/20 text-violet-400 border-violet-500/20',
  education: 'from-indigo-500/20 to-blue-500/20 text-indigo-400 border-indigo-500/20',
  insurance: 'from-teal-500/20 to-emerald-500/20 text-teal-400 border-teal-500/20',
  women: 'from-pink-500/20 to-rose-500/20 text-pink-400 border-pink-500/20',
  pension: 'from-orange-500/20 to-amber-500/20 text-orange-400 border-orange-500/20',
  default: 'from-primary-500/20 to-accent-cyan/20 text-primary-400 border-primary-500/20',
};

function SchemeGridCard({ scheme, index }) {
  const [ref, visible] = useScrollReveal(0.1);
  const [expanded, setExpanded] = useState(false);
  const catColor = categoryColors[scheme.category?.[0]] || categoryColors.default;

  return (
    <div ref={ref} className={`glass-card p-6 rounded-2xl card-hover group cursor-pointer transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
      style={{ transitionDelay: `${index * 80}ms` }}
      onClick={() => setExpanded(!expanded)}>
      <div className="flex items-start justify-between mb-4">
        <div className={`p-2.5 rounded-xl bg-gradient-to-br ${catColor} border`}>
          <FileText className="w-5 h-5" />
        </div>
        <div className="flex gap-1.5">
          {scheme.category?.slice(0, 2).map(c => (
            <span key={c} className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-white/5 text-dark-400 border border-white/5">
              {c}
            </span>
          ))}
        </div>
      </div>

      <h3 className="text-base font-bold text-white mb-2 group-hover:text-primary-300 transition-colors">{scheme.name}</h3>
      <p className="text-dark-400 text-sm leading-relaxed mb-4 line-clamp-2">{scheme.description}</p>

      {scheme.benefits && (
        <div className="space-y-1 mb-4">
          {scheme.benefits.slice(0, 2).map((b, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-dark-300">
              <ChevronRight className="w-3 h-3 text-accent-emerald mt-0.5 flex-shrink-0" />
              <span>{b}</span>
            </div>
          ))}
        </div>
      )}

      {expanded && (
        <div className="mt-4 pt-4 border-t border-white/5 animate-slide-up space-y-3">
          {scheme.ministry && (
            <div className="flex items-center gap-2 text-xs text-dark-400">
              <Users className="w-3 h-3" /> {scheme.ministry}
            </div>
          )}
          {scheme.target_group && (
            <div className="flex items-center gap-2 text-xs text-dark-400">
              <Tag className="w-3 h-3" /> Target: {scheme.target_group.join(', ')}
            </div>
          )}
          {scheme.documents_required && (
            <div>
              <p className="text-xs text-dark-400 mb-1">Documents Required:</p>
              <div className="flex flex-wrap gap-1.5">
                {scheme.documents_required.map((d, i) => (
                  <span key={i} className="px-2 py-0.5 rounded text-[10px] bg-white/5 text-dark-300">{d}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5">
        <span className="text-xs text-dark-500">{expanded ? 'Click to collapse' : 'Click for details'}</span>
        {scheme.official_url && scheme.official_url !== '#' && (
          <a href={scheme.official_url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300 transition-colors">
            <ExternalLink className="w-3 h-3" /> Visit
          </a>
        )}
      </div>
    </div>
  );
}

export default function SchemesPage() {
  const [schemes, setSchemes] = useState(FALLBACK_SCHEMES);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getSchemes(activeCategory, searchQuery || null);
        if (data.schemes?.length) setSchemes(data.schemes);
      } catch { /* use fallback */ }
      try {
        const catData = await getCategories();
        if (catData.categories?.length) setCategories(catData.categories);
      } catch {}
    })();
  }, [activeCategory, searchQuery]);

  const filtered = schemes.filter(s => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
    }
    if (activeCategory) return s.category?.includes(activeCategory);
    return true;
  });

  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 animate-slide-up">
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">
            Explore <span className="gradient-text">Government Schemes</span>
          </h1>
          <p className="text-dark-400 max-w-xl mx-auto">
            Browse through {schemes.length}+ schemes across agriculture, health, housing, education, and more.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="mb-10 space-y-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="relative max-w-xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search schemes by name or keyword..."
              className="w-full glass-input pl-12 pr-5 py-3.5 text-sm text-white placeholder-dark-500" />
          </div>

          <div className="flex items-center justify-center gap-2 flex-wrap">
            <button onClick={() => setActiveCategory(null)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${!activeCategory ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30' : 'text-dark-400 hover:text-white border border-white/5 hover:border-white/10'}`}>
              All
            </button>
            {categories.map(cat => (
              <button key={cat} onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all capitalize ${cat === activeCategory ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30' : 'text-dark-400 hover:text-white border border-white/5 hover:border-white/10'}`}>
                {cat.replace(/-/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((scheme, i) => (
            <SchemeGridCard key={scheme.id} scheme={scheme} index={i} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20 text-dark-400">
            <Filter className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>No schemes found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
