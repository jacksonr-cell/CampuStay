import React, { useState, useEffect } from 'react';
import { Menu, X, LogIn, LogOut, Heart, Building2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export type NavTab =
  | 'home'
  | 'explore'
  | 'about'
  | 'features'
  | 'contact'
  | 'landlord'
  | 'admin'
  | 'saved';

interface NavbarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAccount?: (mode?: 'login' | 'register', role?: 'student' | 'landlord') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  onOpenAccount
}) => {
  const { currentUser, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navLinks: Array<{ id: NavTab; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'explore', label: 'Explore' },
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact' }
  ];

  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
    const isOps = tab === 'landlord' || tab === 'admin';
    window.scrollTo({ top: 0, behavior: isOps ? 'auto' : 'smooth' });
  };

  const handleSignOut = async () => {
    await logout();
    setMobileMenuOpen(false);
    if (currentTab === 'landlord' || currentTab === 'admin' || currentTab === 'saved') {
      onSelectTab('home');
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-transparent pointer-events-none">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 grid grid-cols-2 lg:grid-cols-3 items-center gap-4">
        {/* Zone 1 (Left on Desktop): Architectural Pill Navigation */}
        <nav
          className="hidden lg:flex items-center gap-1.5 pointer-events-auto"
          aria-label="Primary navigation"
        >
          {navLinks.map((link) => {
            const isActive = currentTab === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className={`px-4 py-1.5 rounded-full text-[11px] uppercase tracking-[0.1em] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border backdrop-blur-md ${
                  isActive
                    ? 'bg-[#F4EFE6] text-[#1A1C18] border-[#F4EFE6]/80 shadow-xs'
                    : 'bg-[#242722]/40 text-[#F4EFE6]/90 border-[#F4EFE6]/14 hover:border-[#F4EFE6]/45 hover:text-[#F4EFE6]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 2: Minimalist Geometric Grid Mark + Single-Line Brand Wordmark */}
        <div className="flex lg:justify-center">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="pointer-events-auto flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9894B] rounded-lg px-1 py-1 cursor-pointer whitespace-nowrap shrink-0 group drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]"
          >
            <span
              className="grid grid-cols-3 gap-[2px] w-5 h-5 p-[2px] shrink-0"
              aria-hidden="true"
            >
              <span className="bg-[#F4EFE6] rounded-[1px]" />
              <span className="bg-[#F4EFE6] rounded-[1px]" />
              <span className="bg-[#C9894B] rounded-[1px]" />
              <span className="bg-[#F4EFE6] rounded-[1px]" />
              <span className="bg-[#F4EFE6]/45 rounded-[1px]" />
              <span className="bg-[#F4EFE6] rounded-[1px]" />
              <span className="bg-[#F4EFE6] rounded-[1px]" />
              <span className="bg-[#F4EFE6] rounded-[1px]" />
              <span className="bg-[#F4EFE6] rounded-[1px]" />
            </span>
            <span className="text-lg sm:text-xl font-bold tracking-tight text-[#F4EFE6] group-hover:text-[#C9894B] transition-colors">
              CampusStay
            </span>
          </button>
        </div>

        {/* Zone 3: Role-scoped Session Portal + Mobile Trigger */}
        <div className="flex items-center justify-end gap-2">
          <div className="hidden lg:flex items-center gap-1.5 pointer-events-auto">
            {currentUser ? (
              <>
                {currentUser.role === 'student' && (
                  <button
                    type="button"
                    onClick={() => handleNav('saved')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.08em] font-semibold transition-all cursor-pointer border backdrop-blur-md ${
                      currentTab === 'saved'
                        ? 'bg-[#F4EFE6] text-[#1A1C18] border-[#F4EFE6]/80'
                        : 'bg-[#242722]/55 text-[#F4EFE6]/90 border-[#F4EFE6]/16 hover:border-[#F4EFE6]/45'
                    }`}
                  >
                    <Heart className="w-3 h-3 text-[#C9894B]" />
                    <span>My Stays</span>
                  </button>
                )}

                {(currentUser.role === 'landlord' || currentUser.role === 'admin') && (
                  <button
                    type="button"
                    onClick={() => handleNav('landlord')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.08em] font-semibold transition-all cursor-pointer border backdrop-blur-md ${
                      currentTab === 'landlord'
                        ? 'bg-[#F4EFE6] text-[#1A1C18] border-[#F4EFE6]/80'
                        : 'bg-[#242722]/55 text-[#F4EFE6]/90 border-[#F4EFE6]/16 hover:border-[#F4EFE6]/45'
                    }`}
                  >
                    <Building2 className="w-3 h-3 text-[#C9894B]" />
                    <span>Landlord Hub</span>
                  </button>
                )}

                {currentUser.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.08em] font-semibold transition-all cursor-pointer border backdrop-blur-md ${
                      currentTab === 'admin'
                        ? 'bg-[#C9894B] text-[#1A1C18] border-[#C9894B]'
                        : 'bg-[#242722]/55 text-[#F4EFE6]/90 border-[#F4EFE6]/16 hover:border-[#C9894B]'
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>Moderation</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  title={`Sign out (${currentUser.fullName})`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.08em] font-semibold bg-[#242722]/55 text-[#B8B1A5] hover:text-[#F4EFE6] border border-[#F4EFE6]/14 hover:border-[#F4EFE6]/40 backdrop-blur-md cursor-pointer transition-colors"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              onOpenAccount && (
                <button
                  type="button"
                  onClick={() => onOpenAccount('login', 'student')}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[11px] uppercase tracking-[0.1em] font-semibold bg-[#242722]/55 text-[#F4EFE6]/90 border border-[#F4EFE6]/18 hover:border-[#C9894B] hover:text-[#F4EFE6] backdrop-blur-md cursor-pointer transition-colors"
                >
                  <LogIn className="w-3 h-3 text-[#C9894B]" />
                  <span>Sign In</span>
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="pointer-events-auto lg:hidden p-2 rounded-full text-[#F4EFE6] bg-[#242722]/60 backdrop-blur-md hover:bg-[#2E322B] border border-[#F4EFE6]/14 cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="pointer-events-auto lg:hidden border-t border-[#F4EFE6]/12 bg-[#1A1C18]/95 backdrop-blur-xl px-5 py-3 space-y-1">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNav(link.id)}
              className={`block w-full text-left px-3 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                currentTab === link.id
                  ? 'bg-[#F4EFE6] text-[#1A1C18] font-semibold'
                  : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('features')}
            className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#B8B1A5] hover:text-[#F4EFE6] cursor-pointer"
          >
            Features
          </button>

          {currentUser ? (
            <>
              {currentUser.role === 'student' && (
                <button
                  type="button"
                  onClick={() => handleNav('saved')}
                  className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#C9894B] hover:text-[#F4EFE6] cursor-pointer"
                >
                  My Stays
                </button>
              )}
              {(currentUser.role === 'landlord' || currentUser.role === 'admin') && (
                <button
                  type="button"
                  onClick={() => handleNav('landlord')}
                  className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#C9894B] hover:text-[#F4EFE6] cursor-pointer"
                >
                  Landlord Hub
                </button>
              )}
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#4ADE80] hover:text-[#F4EFE6] cursor-pointer"
                >
                  Moderation
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-rose-300 hover:bg-[#242722] cursor-pointer"
              >
                Sign Out ({currentUser.fullName})
              </button>
            </>
          ) : (
            onOpenAccount && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAccount('login', 'student');
                }}
                className="block w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-[#C9894B] hover:text-[#F4EFE6] cursor-pointer"
              >
                Sign In / Register
              </button>
            )
          )}
        </div>
      )}
    </header>
  );
};

