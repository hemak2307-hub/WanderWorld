import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Compass,
  LogOut,
  Menu,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import BrandMark from '../common/BrandMark';
import { ACCOUNT_MENU_LINKS, PRIMARY_NAV_LINKS } from '../../data/navigation';
import { useAuth } from '../../context/AuthContext';

const ACCOUNT_ICONS = {
  '/my-trips': Compass,
  '/profile': User,
  '/assistant': Sparkles,
  '/signup': UserPlus,
};

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const accountRef = useRef(null);
  const mobileCloseRef = useRef(null);

  const visibleAccountLinks = ACCOUNT_MENU_LINKS.filter(
    (item) => !(user && item.guestOnly)
  );

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 36);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setAccountOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const handleClickOutside = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    mobileCloseRef.current?.focus();

    const handleEscape = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
  }, [mobileOpen]);

  const handleSignOut = async () => {
    try {
      await signOut();
      setAccountOpen(false);
      setMobileOpen(false);
      navigate('/');
    } catch {
      // Ignore if unconfigured
    }
  };

  const isAccountActive = visibleAccountLinks.some((item) => item.to === pathname);
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Account';

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          scrolled || mobileOpen
            ? 'bg-[#0E0E0F]/94 backdrop-blur-md border-b border-[#F3EBDD]/12 py-3.5'
            : 'bg-gradient-to-b from-[#0E0E0F]/82 via-[#0E0E0F]/38 to-transparent border-b border-transparent py-5'
        }`}
      >
        <nav
          aria-label="Primary navigation"
          className="mx-auto flex max-w-7xl items-center justify-between px-6 lg:px-12"
        >
          <BrandMark />

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-8 lg:flex xl:gap-10">
            <ul className="flex items-center gap-7 xl:gap-9">
              {PRIMARY_NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `relative py-1 text-[0.73rem] uppercase tracking-[0.22em] transition-colors duration-300 ${
                        isActive
                          ? 'text-[#C8A45D]'
                          : 'text-[#F3EBDD]/85 hover:text-[#F3EBDD]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {link.label}
                        <span
                          aria-hidden="true"
                          className={`absolute inset-x-0 -bottom-1 h-px bg-[#C8A45D] transition-transform duration-300 origin-left ${
                            isActive ? 'scale-x-100' : 'scale-x-0'
                          }`}
                        />
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>

            <span aria-hidden="true" className="h-4 w-px bg-[#F3EBDD]/18" />

            <div className="flex items-center gap-5">
              {/* Account Menu Dropdown */}
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-controls="account-menu-dropdown"
                  className={`inline-flex items-center gap-2 py-1.5 text-[0.73rem] uppercase tracking-[0.22em] transition-colors duration-300 cursor-pointer ${
                    accountOpen || isAccountActive
                      ? 'text-[#C8A45D]'
                      : 'text-[#F3EBDD]/85 hover:text-[#F3EBDD]'
                  }`}
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt=""
                      className="h-5 w-5 rounded-full border border-[#C8A45D]/50 object-cover"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5 stroke-[1.6]" aria-hidden="true" />
                  )}
                  <span className="max-w-[120px] truncate">{user ? displayName : 'Account'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-300 ${
                      accountOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      id="account-menu-dropdown"
                      role="menu"
                      aria-label="Account navigation"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 mt-4 w-72 border border-[#F3EBDD]/16 bg-[#131315]/98 p-2 shadow-2xl shadow-black/60 backdrop-blur-lg"
                    >
                      <div className="border-b border-[#F3EBDD]/10 px-4 py-3">
                        <p className="text-[0.65rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                          {user ? 'Signed In' : 'Member Concierge'}
                        </p>
                        <p className="mt-1 truncate text-xs text-[#C2B8A8]">
                          {user ? user.email : 'Personal workspace & planning tools'}
                        </p>
                      </div>
                      <ul className="py-1.5">
                        {visibleAccountLinks.map((item) => {
                          const Icon = ACCOUNT_ICONS[item.to] || User;
                          return (
                            <li key={item.to} role="none">
                              <Link
                                role="menuitem"
                                to={item.to}
                                onClick={() => setAccountOpen(false)}
                                className="group flex items-start gap-3.5 px-4 py-3 transition-colors duration-200 hover:bg-[#1E1E22]"
                              >
                                <Icon
                                  className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]/85 transition-colors group-hover:text-[#C8A45D]"
                                  aria-hidden="true"
                                />
                                <span>
                                  <span className="block text-[0.78rem] font-medium uppercase tracking-[0.16em] text-[#F3EBDD] transition-colors group-hover:text-[#C8A45D]">
                                    {item.label}
                                  </span>
                                  <span className="mt-0.5 block text-xs text-[#C2B8A8]">
                                    {item.description}
                                  </span>
                                </span>
                              </Link>
                            </li>
                          );
                        })}

                        {user && (
                          <li role="none" className="mt-1 border-t border-[#F3EBDD]/10 pt-1">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={handleSignOut}
                              className="group flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors duration-200 hover:bg-[#1E1E22] cursor-pointer"
                            >
                              <LogOut
                                className="h-4 w-4 shrink-0 text-[#A8684A]"
                                aria-hidden="true"
                              />
                              <span className="text-[0.78rem] font-medium uppercase tracking-[0.16em] text-[#F3EBDD] group-hover:text-[#E29876]">
                                Sign Out
                              </span>
                            </button>
                          </li>
                        )}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {user ? (
                <Link
                  to="/profile"
                  className="border border-[#C8A45D]/65 px-5 py-2 text-[0.72rem] uppercase tracking-[0.22em] text-[#F3EBDD] transition-all duration-300 hover:border-[#C8A45D] hover:bg-[#C8A45D] hover:text-[#0E0E0F]"
                >
                  Profile
                </Link>
              ) : (
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `border px-5 py-2 text-[0.72rem] uppercase tracking-[0.22em] transition-all duration-300 ${
                      isActive
                        ? 'border-[#C8A45D] bg-[#C8A45D] text-[#0E0E0F]'
                        : 'border-[#C8A45D]/65 text-[#F3EBDD] hover:border-[#C8A45D] hover:bg-[#C8A45D] hover:text-[#0E0E0F]'
                    }`
                  }
                >
                  Sign In
                </NavLink>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            className="inline-flex h-10 w-10 items-center justify-center border border-[#F3EBDD]/20 text-[#F3EBDD] transition-colors hover:border-[#C8A45D] hover:text-[#C8A45D] lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </nav>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-[60] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            id="mobile-navigation-drawer"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 top-0 flex h-full w-full max-w-sm flex-col justify-between overflow-y-auto border-l border-[#F3EBDD]/14 bg-[#0E0E0F] px-7 py-6"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#F3EBDD]/12 pb-5">
                  <BrandMark />
                  <button
                    ref={mobileCloseRef}
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="inline-flex h-10 w-10 items-center justify-center border border-[#F3EBDD]/20 text-[#F3EBDD] transition-colors hover:border-[#C8A45D] hover:text-[#C8A45D] cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <ul className="mt-8 space-y-1">
                  {PRIMARY_NAV_LINKS.map((link) => (
                    <li key={link.to}>
                      <NavLink
                        to={link.to}
                        end={link.to === '/'}
                        className={({ isActive }) =>
                          `block border-b border-[#F3EBDD]/8 py-4 font-serif text-2xl transition-colors ${
                            isActive
                              ? 'text-[#C8A45D]'
                              : 'text-[#F3EBDD] hover:text-[#C8A45D]'
                          }`
                        }
                      >
                        {link.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  <p className="text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                    {user ? displayName : 'Account Menu'}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {visibleAccountLinks.map((item) => {
                      const Icon = ACCOUNT_ICONS[item.to] || User;
                      return (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            className="flex items-center gap-3.5 py-2.5 text-[0.82rem] uppercase tracking-[0.18em] text-[#F3EBDD]/88 transition-colors hover:text-[#C8A45D]"
                          >
                            <Icon className="h-4 w-4 text-[#C8A45D]" aria-hidden="true" />
                            <span>{item.label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <div className="mt-10 border-t border-[#F3EBDD]/12 pt-6">
                {user ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center justify-center gap-2 border border-[#A8684A]/60 px-6 py-3.5 text-[0.75rem] font-medium uppercase tracking-[0.22em] text-[#E8B298] transition-colors hover:bg-[#A8684A]/20 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="flex w-full items-center justify-center border border-[#C8A45D] bg-[#C8A45D] px-6 py-3.5 text-[0.75rem] font-medium uppercase tracking-[0.22em] text-[#0E0E0F] transition-colors hover:bg-[#D9BC82]"
                  >
                    Sign In
                  </Link>
                )}
                <p className="mt-4 text-center text-[0.7rem] tracking-[0.16em] text-[#C2B8A8] uppercase">
                  Discover · Plan · Share
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
