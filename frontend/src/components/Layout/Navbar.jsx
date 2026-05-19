import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Sparkles, LogOut, LayoutDashboard, ChevronDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const publicLinks = [
  { path: '/', label: 'Home' },
  { path: '/schemes', label: 'Schemes' },
  { path: '/compare', label: 'Compare' },
];

const authLinks = [
  { path: '/chat', label: 'AI Chat' },
  { path: '/jobs', label: 'Jobs' },
  { path: '/resume', label: 'Resume' },
  { path: '/career', label: 'Career' },
  { path: '/map', label: 'Map' },
  { path: '/check', label: 'Quick Check' },
  { path: '/dashboard', label: 'Dashboard' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  const navLinks = [...publicLinks, ...(isAuthenticated ? authLinks : [])];

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => setIsOpen(false), [location]);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => { logout(); setDropdownOpen(false); navigate('/'); };
  const getInitials = (name) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-700 ${
        scrolled ? 'glass-nav py-2.5' : 'bg-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden group-hover:scale-110 transition-transform duration-500">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-500 to-accent-cyan opacity-90" />
              <div className="absolute inset-0 bg-gradient-to-br from-primary-400 to-accent-cyan opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <Sparkles className="w-5 h-5 text-white relative z-10" />
            </div>
            <div>
              <span className="text-xl font-bold gradient-text tracking-tight">Sahayak</span>
              <span className="hidden sm:block text-[10px] text-grey-600 -mt-0.5 tracking-[0.2em] uppercase">AI Assistant</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(link => (
              <Link key={link.path} to={link.path}
                className={`relative px-4 py-2 rounded-xl text-sm font-medium transition-all duration-500 ${
                  location.pathname === link.path
                    ? 'text-white'
                    : 'text-grey-500 hover:text-grey-200'
                }`}>
                {location.pathname === link.path && (
                  <motion.div layoutId="nav-pill"
                    className="absolute inset-0 bg-white/[0.06] rounded-xl border border-white/[0.08]"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }} />
                )}
                <span className="relative z-10">{link.label}</span>
              </Link>
            ))}

            {isAuthenticated ? (
              <div className="relative ml-3" ref={dropdownRef}>
                <button onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-white/[0.04] transition-all duration-300" id="user-menu-btn">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center text-xs font-bold text-white shadow-md">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt="" className="w-full h-full rounded-lg object-cover" />
                    ) : getInitials(user?.name)}
                  </div>
                  <span className="text-sm text-grey-300 font-medium hidden lg:block max-w-[100px] truncate">{user?.name}</span>
                  <ChevronDown className={`w-3 h-3 text-grey-600 transition-transform duration-300 ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.95 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 top-full mt-2 w-56 glass-card p-2 shadow-2xl border border-white/[0.08]"
                    >
                      <div className="px-3 py-2.5 mb-1 border-b border-white/[0.06]">
                        <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                        <p className="text-xs text-grey-500 truncate">{user?.email}</p>
                      </div>
                      <Link to="/dashboard" onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-grey-400 hover:text-white hover:bg-white/[0.04] transition-all">
                        <LayoutDashboard className="w-4 h-4" /> Dashboard
                      </Link>
                      <button onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-accent-rose hover:bg-accent-rose/10 transition-all" id="logout-btn">
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link to="/login" className="ml-3 btn-primary text-sm !px-5 !py-2" id="nav-login-btn">
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile toggle */}
          <button onClick={() => setIsOpen(!isOpen)} className="md:hidden p-2 text-grey-400 hover:text-white transition-colors">
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden overflow-hidden"
            >
              <div className="mt-4 pb-4">
                <div className="glass rounded-2xl p-4 space-y-1">
                  {isAuthenticated && (
                    <div className="flex items-center gap-3 px-4 py-3 mb-2 border-b border-white/[0.06]">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center text-sm font-bold text-white">
                        {getInitials(user?.name)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{user?.name}</p>
                        <p className="text-xs text-grey-500">{user?.email}</p>
                      </div>
                    </div>
                  )}
                  {navLinks.map((link, i) => (
                    <motion.div key={link.path}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.3 }}
                    >
                      <Link to={link.path}
                        className={`block px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                          location.pathname === link.path
                            ? 'bg-white/[0.06] text-white'
                            : 'text-grey-400 hover:text-white hover:bg-white/[0.03]'
                        }`}>
                        {link.label}
                      </Link>
                    </motion.div>
                  ))}
                  {isAuthenticated ? (
                    <button onClick={handleLogout}
                      className="block w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-accent-rose hover:bg-accent-rose/10 transition-all">
                      Sign Out
                    </button>
                  ) : (
                    <Link to="/login" className="block btn-primary text-center text-sm mt-3">
                      Sign In
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}
