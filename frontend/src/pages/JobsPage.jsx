import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Briefcase, MapPin, Filter, Sparkles, Loader2, Inbox } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useJobs } from '../hooks/useJobs';
import { useScrollReveal } from '../hooks/useAnimations';
import JobCard from '../components/JobCard';

function RevealSection({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal(0.1);
  return (
    <div ref={ref}
      className={`transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'} ${className}`}
      style={{ transitionDelay: `${delay}ms`, transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>{children}</div>
  );
}

export default function JobsPage() {
  const { user } = useAuth();
  const userId = user?.id;
  const { jobs, loading, total, queryUsed, search, debouncedSearch, loadRecommended, save, unsave, isJobSaved } = useJobs(userId);

  const [query, setQuery] = useState('');
  const [skills, setSkills] = useState('');
  const [location, setLocation] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Load recommended jobs on mount
  useEffect(() => {
    if (userId) {
      loadRecommended();
    } else {
      search('', '', '', 1);
    }
  }, [userId, loadRecommended, search]);

  const handleSearch = (e) => {
    e?.preventDefault();
    search(query, skills, location, 1);
  };

  const handleQueryChange = (val) => {
    setQuery(val);
    debouncedSearch(val, skills, location);
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <RevealSection className="mb-8">
          <div className="text-center mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-sm text-primary-400 mb-4"
            >
              <Briefcase className="w-4 h-4" />
              <span className="tracking-wide">Off-Campus Job Opportunities</span>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0)' }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-4xl sm:text-5xl font-bold tracking-tight mb-4"
            >
              <span className="text-white">Find Your </span>
              <span className="gradient-text">Dream Job</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-grey-500 text-lg max-w-xl mx-auto"
            >
              AI-matched jobs based on your skills and profile. Combined with government scheme recommendations.
            </motion.p>
          </div>
        </RevealSection>

        {/* Search Bar */}
        <RevealSection delay={100} className="mb-8">
          <form onSubmit={handleSearch} className="glass-card p-4 rounded-2xl">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-grey-600" />
                <input
                  type="text"
                  value={query}
                  onChange={e => handleQueryChange(e.target.value)}
                  placeholder="Search jobs... e.g. developer, analyst, engineer"
                  className="w-full glass-input pl-12 pr-4 py-3.5 text-sm text-white placeholder-grey-600"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={`btn-ghost text-sm !px-4 flex items-center gap-2 ${showFilters ? 'bg-white/[0.06]' : ''}`}
              >
                <Filter className="w-4 h-4" /> Filters
              </button>
              <button type="submit" className="btn-primary text-sm !px-8 flex items-center gap-2">
                <Search className="w-4 h-4" /> Search
              </button>
            </div>

            {/* Expandable Filters */}
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 pt-4 border-t border-white/[0.04] grid sm:grid-cols-2 gap-3"
              >
                <div className="relative">
                  <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-grey-600" />
                  <input
                    type="text"
                    value={skills}
                    onChange={e => setSkills(e.target.value)}
                    placeholder="Skills (comma separated): react, python, sql"
                    className="w-full glass-input pl-11 pr-4 py-3 text-sm text-white placeholder-grey-600"
                  />
                </div>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-grey-600" />
                  <input
                    type="text"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    placeholder="Location: Bangalore, Mumbai, Remote"
                    className="w-full glass-input pl-11 pr-4 py-3 text-sm text-white placeholder-grey-600"
                  />
                </div>
              </motion.div>
            )}
          </form>
        </RevealSection>

        {/* Results Header */}
        {queryUsed && (
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <p className="text-sm text-grey-400">
                {loading ? 'Searching...' : `${total} results`}
                {queryUsed && <span className="text-grey-600"> for "{queryUsed}"</span>}
              </p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="glass-card p-6 rounded-2xl">
                <div className="flex gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="h-5 w-3/4 rounded-lg bg-white/[0.04] shimmer" />
                    <div className="h-4 w-1/2 rounded-lg bg-white/[0.03] shimmer" />
                    <div className="h-3 w-1/3 rounded-lg bg-white/[0.02] shimmer" />
                    <div className="flex gap-2 mt-4">
                      <div className="h-6 w-16 rounded-md bg-white/[0.03] shimmer" />
                      <div className="h-6 w-16 rounded-md bg-white/[0.03] shimmer" />
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-white/[0.03] shimmer" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Results Grid */}
        {!loading && jobs.length > 0 && (
          <div className="grid md:grid-cols-2 gap-4">
            {jobs.map((job, i) => (
              <JobCard
                key={job.job_id || i}
                job={job}
                index={i}
                isSaved={isJobSaved(job.job_id)}
                onSave={save}
                onUnsave={unsave}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && jobs.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20"
          >
            <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-primary-400/10 to-accent-cyan/5 flex items-center justify-center">
              <Inbox className="w-10 h-10 text-grey-600" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No jobs found</h3>
            <p className="text-grey-500 text-sm max-w-md mx-auto mb-6">
              Try adjusting your search query or filters. Upload your resume for personalized recommendations.
            </p>
            <button onClick={() => search('', '', '', 1)} className="btn-primary text-sm !px-6">
              Show All Jobs
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
