import { useState, useEffect } from 'react';
import { ArrowLeftRight, XCircle, ChevronRight, ExternalLink, Search } from 'lucide-react';
import { getSchemes } from '../services/api';

export default function SchemeCompare({ initialSchemes = [] }) {
  const [allSchemes, setAllSchemes] = useState([]);
  const [selected, setSelected] = useState(initialSchemes.slice(0, 4).map(s => s.id || s.scheme_id));
  const [search, setSearch] = useState('');

  useEffect(() => {
    (async () => {
      try { const data = await getSchemes(); if (data.schemes) setAllSchemes(data.schemes); } catch {}
    })();
  }, []);

  const selectedSchemes = selected.map(id => allSchemes.find(s => s.id === id)).filter(Boolean);
  const filteredSchemes = allSchemes.filter(s =>
    !selected.includes(s.id) && (s.name.toLowerCase().includes(search.toLowerCase()) || s.description?.toLowerCase().includes(search.toLowerCase()))
  );

  const addScheme = (id) => { if (selected.length < 4) setSelected([...selected, id]); };
  const removeScheme = (id) => setSelected(selected.filter(s => s !== id));

  const fields = [
    { key: 'ministry', label: 'Ministry' },
    { key: 'benefits', label: 'Key Benefits', render: (v) => v?.slice(0, 2).join('; ') || '—' },
    { key: 'benefit_amount', label: 'Benefit Amount', render: (v, s) => v ? `₹${v.toLocaleString()} (${s.benefit_type || ''})` : '—' },
    { key: 'occupation', label: 'Target Occupation', render: (_, s) => s.eligibility?.occupation?.join(', ') || 'Any' },
    { key: 'age', label: 'Age Range', render: (_, s) => { const a = s.eligibility?.age; return a ? `${a.min || 0}–${a.max || '∞'}` : 'Any'; }},
    { key: 'income', label: 'Max Income', render: (_, s) => { const i = s.eligibility?.income?.max; return i ? `₹${i.toLocaleString()}` : 'No limit'; }},
    { key: 'gender', label: 'Gender', render: (_, s) => s.eligibility?.gender === 'any' ? 'Any' : s.eligibility?.gender || 'Any' },
    { key: 'documents', label: 'Documents', render: (_, s) => s.documents_required?.length || 0 },
  ];

  return (
    <div className="space-y-6">
      {selected.length < 4 && (
        <div className="glass-card p-5 rounded-2xl">
          <div className="relative mb-3">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-grey-600" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search schemes to compare..." className="w-full glass-input pl-11 pr-4 py-3 text-sm text-white placeholder-grey-600" />
          </div>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {filteredSchemes.slice(0, 10).map(s => (
              <button key={s.id} onClick={() => addScheme(s.id)}
                className="px-3 py-1.5 rounded-xl text-xs bg-white/[0.03] text-grey-400 hover:bg-primary-400/12 hover:text-primary-400 transition-all duration-300 border border-white/[0.04]">
                + {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedSchemes.length < 2 ? (
        <div className="glass-card p-12 rounded-2xl text-center">
          <ArrowLeftRight className="w-10 h-10 mx-auto mb-3 text-grey-700" />
          <p className="text-grey-500 text-sm">Select at least 2 schemes to compare</p>
        </div>
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-white/[0.04]">
                <th className="p-4 text-left text-grey-500 font-medium w-32">Feature</th>
                {selectedSchemes.map(s => (
                  <th key={s.id} className="p-4 text-left min-w-[180px]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-white font-semibold text-xs leading-tight">{s.name}</span>
                      <button onClick={() => removeScheme(s.id)} className="text-grey-600 hover:text-accent-rose flex-shrink-0 transition-colors">
                        <XCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map(f => (
                <tr key={f.key} className="border-b border-white/[0.03] hover:bg-white/[0.01] transition-colors">
                  <td className="p-4 text-grey-500 font-medium">{f.label}</td>
                  {selectedSchemes.map(s => (
                    <td key={s.id} className="p-4 text-grey-400">
                      {f.render ? f.render(s[f.key], s) : (s[f.key] || '—')}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-b border-white/[0.03]">
                <td className="p-4 text-grey-500 font-medium">Website</td>
                {selectedSchemes.map(s => (
                  <td key={s.id} className="p-4">
                    {s.official_url && (
                      <a href={s.official_url} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary-400 hover:text-primary-300 transition-colors">
                        <ExternalLink className="w-3 h-3" /> Visit
                      </a>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
