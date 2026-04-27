import { Home, GraduationCap, Briefcase, Sprout, Heart, TrendingUp } from 'lucide-react';

const GOALS = [
  { id: 'house', label: 'House', labelHi: 'घर', icon: Home, color: 'from-amber-500 to-orange-500', desc: 'Housing & shelter schemes' },
  { id: 'education', label: 'Education', labelHi: 'शिक्षा', icon: GraduationCap, color: 'from-blue-500 to-indigo-500', desc: 'Scholarships & education' },
  { id: 'job', label: 'Job', labelHi: 'नौकरी', icon: Briefcase, color: 'from-emerald-500 to-green-500', desc: 'Employment & skill training' },
  { id: 'farming', label: 'Farming', labelHi: 'खेती', icon: Sprout, color: 'from-lime-500 to-green-600', desc: 'Agriculture & rural support' },
  { id: 'health', label: 'Health', labelHi: 'स्वास्थ्य', icon: Heart, color: 'from-rose-500 to-pink-500', desc: 'Health & insurance coverage' },
  { id: 'business', label: 'Business', labelHi: 'व्यापार', icon: TrendingUp, color: 'from-violet-500 to-purple-500', desc: 'Loans & entrepreneurship' },
];

export default function GoalSelector({ onSelect, language = 'en' }) {
  return (
    <div className="px-4 py-8 max-w-2xl mx-auto animate-fade-in">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">
          {language === 'hi' ? 'आपको किस चीज़ में मदद चाहिए?' : 'What do you need help with?'}
        </h2>
        <p className="text-dark-400 text-sm">
          {language === 'hi' ? 'अपना लक्ष्य चुनें और हम आपके लिए सही योजनाएँ खोजेंगे' : 'Select your goal and we\'ll find the right schemes for you'}
        </p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {GOALS.map((g, i) => (
          <button key={g.id} onClick={() => onSelect(g.id)}
            className="glass-card p-5 rounded-2xl card-hover group text-left transition-all duration-500 animate-slide-up"
            style={{ animationDelay: `${i * 80}ms` }}>
            <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${g.color} flex items-center justify-center mb-3 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg`}>
              <g.icon className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-sm font-bold text-white mb-1">{language === 'hi' ? g.labelHi : g.label}</h3>
            <p className="text-[11px] text-dark-400 leading-relaxed">{g.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
