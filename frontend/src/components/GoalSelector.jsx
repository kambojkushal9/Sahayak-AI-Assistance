import { Home, GraduationCap, Briefcase, Sprout, Heart, TrendingUp, Compass, BookOpen, Award, MapPin } from 'lucide-react';
import { useTilt } from '../hooks/useAnimations';
import { motion } from 'framer-motion';

const GOALS = [
  { id: 'job', label: 'Find a Job', labelHi: 'नौकरी खोजें', icon: Briefcase, color: 'from-accent-emerald to-green-500', desc: 'AI-matched jobs based on your skills' },
  { id: 'career', label: 'Career Growth', labelHi: 'करियर विकास', icon: Compass, color: 'from-accent-cyan to-blue-500', desc: 'Career path analysis & recommendations' },
  { id: 'education', label: 'Study Further', labelHi: 'आगे पढ़ें', icon: GraduationCap, color: 'from-primary-400 to-accent-indigo', desc: 'Scholarships & education schemes' },
  { id: 'business', label: 'Start Business', labelHi: 'व्यापार शुरू करें', icon: TrendingUp, color: 'from-accent-violet to-purple-500', desc: 'Loans, grants & entrepreneurship' },
  { id: 'skills', label: 'Learn Skills', labelHi: 'कौशल सीखें', icon: BookOpen, color: 'from-accent-amber to-orange-500', desc: 'Skill development & training programs' },
  { id: 'house', label: 'Housing', labelHi: 'घर', icon: Home, color: 'from-yellow-400 to-amber-500', desc: 'Housing & shelter schemes' },
  { id: 'farming', label: 'Farming', labelHi: 'खेती', icon: Sprout, color: 'from-lime-400 to-green-600', desc: 'Agriculture & rural support' },
  { id: 'health', label: 'Healthcare', labelHi: 'स्वास्थ्य', icon: Heart, color: 'from-accent-rose to-accent-pink', desc: 'Health insurance & medical aid' },
  { id: 'scholarship', label: 'Scholarship', labelHi: 'छात्रवृत्ति', icon: Award, color: 'from-indigo-400 to-blue-600', desc: 'Financial aid for students' },
];

function GoalCard({ goal, onSelect, language, index }) {
  const tiltRef = useTilt(8);
  const Icon = goal.icon;
  return (
    <motion.button
      ref={tiltRef}
      onClick={() => onSelect(goal.id)}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="glass-card p-5 group text-left h-full relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      <div className="relative">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${goal.color} flex items-center justify-center mb-3 group-hover:scale-110 group-hover:shadow-xl transition-all duration-500`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <h3 className="text-sm font-bold text-white mb-1 tracking-tight group-hover:text-white/90 transition-colors">
          {language === 'hi' ? goal.labelHi : goal.label}
        </h3>
        <p className="text-[11px] text-grey-500 leading-relaxed">{goal.desc}</p>
      </div>

      {/* Hover indicator */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left"
        style={{ backgroundImage: `linear-gradient(to right, var(--tw-gradient-stops))` }}>
      </div>
    </motion.button>
  );
}

export default function GoalSelector({ onSelect, language = 'en' }) {
  return (
    <div className="px-4 py-8 max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-xs text-primary-400 mb-4 tracking-wider">
          <Compass className="w-3.5 h-3.5" /> Goal-Based AI
        </div>
        <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">
          {language === 'hi' ? 'आपको किस चीज़ में मदद चाहिए?' : 'What do you need help with?'}
        </h2>
        <p className="text-grey-500 text-sm">
          {language === 'hi' ? 'अपना लक्ष्य चुनें — हम AI से आपके लिए सही योजनाएँ और नौकरियाँ खोजेंगे' : 'Select your goal — our AI will find matching schemes, jobs & opportunities'}
        </p>
      </motion.div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {GOALS.map((g, i) => (
          <GoalCard key={g.id} goal={g} onSelect={onSelect} language={language} index={i} />
        ))}
      </div>
    </div>
  );
}
