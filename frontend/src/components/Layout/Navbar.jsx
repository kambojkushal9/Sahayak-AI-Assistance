import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Sparkles, LogOut, User, LayoutDashboard, ChevronDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const publicLinks = [
  { path: '/', label: 'Home' },
  { path: '/schemes', label: 'Schemes' },
  { path: '/compare', label: 'Compare' },
];

const authLinks = [
  { path: '/chat', label: 'AI Chat' },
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

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    navigate('/');
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
      scrolled ? 'glass-dark py-3' : 'bg-transparent py-5'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center shadow-lg shadow-primary-500/30 group-hover:shadow-primary-500/50 transition-all duration-300 group-hover:scale-110">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold gradient-text">Sahayak</span>
              <span className="hidden sm:block text-[10px] text-dark-400 -mt-1 tracking-wider">AI DECISION ASSISTANT</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(link => (
              <Link key={link.path} to={link.path}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
                  location.pathname === link.path
                    ? 'bg-primary-500/20 text-primary-300 shadow-inner'
                    : 'text-dark-300 hover:text-white hover:bg-white/5'
                }`}>
                {link.label}
              </Link>
            ))}

            {isAuthenticated ? (
              /* User Dropdown */
              <div className="relative ml-3" ref={dropdownRef}>
                <button onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-white/5 transition-all duration-300 group"
                  id="user-menu-btn">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-emerald flex items-center justify-center text-xs font-bold text-white shadow-md">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt="" className="w-full h-full rounded-lg object-cover" />
                    ) : (
                      getInitials(user?.name)
                    )}
                  </div>
                  <span className="text-sm text-dark-200 font-medium hidden lg:block max-w-[100px] truncate">{user?.name}</span>
                  <ChevronDown className={`w-3 h-3 text-dark-400 transition-transform duration-300 ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 glass-card rounded-xl p-2 shadow-2xl animate-slide-up border border-white/[0.08]">
                    <div className="px-3 py-2 mb-1 border-b border-white/[0.06]">
                      <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                      <p className="text-xs text-dark-400 truncate">{user?.email}</p>
                    </div>
                    <Link to="/dashboard" onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-dark-300 hover:text-white hover:bg-white/5 transition-all">
                      <LayoutDashboard className="w-4 h-4" /> Dashboard
                    </Link>
                    <button onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-rose-400 hover:bg-rose-500/10 transition-all"
                      id="logout-btn">
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="ml-3 btn-primary text-sm !px-5 !py-2" id="nav-login-btn">
                Sign In →
              </Link>
            )}
          </div>

          {/* Mobile toggle */}
          <button onClick={() => setIsOpen(!isOpen)} className="md:hidden p-2 text-dark-300 hover:text-white">
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden mt-4 pb-4 animate-slide-up">
            <div className="glass rounded-2xl p-4 space-y-1">
              {isAuthenticated && (
                <div className="flex items-center gap-3 px-4 py-3 mb-2 border-b border-white/[0.06]">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-accent-emerald flex items-center justify-center text-sm font-bold text-white">
                    {getInitials(user?.name)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{user?.name}</p>
                    <p className="text-xs text-dark-400">{user?.email}</p>
                  </div>
                </div>
              )}
              {navLinks.map(link => (
                <Link key={link.path} to={link.path}
                  className={`block px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    location.pathname === link.path
                      ? 'bg-primary-500/20 text-primary-300'
                      : 'text-dark-300 hover:text-white hover:bg-white/5'
                  }`}>
                  {link.label}
                </Link>
              ))}
              {isAuthenticated ? (
                <button onClick={handleLogout}
                  className="block w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-all">
                  Sign Out
                </button>
              ) : (
                <Link to="/login" className="block btn-primary text-center text-sm mt-3">
                  Sign In →
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
