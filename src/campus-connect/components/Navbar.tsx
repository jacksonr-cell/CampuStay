import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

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
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab
}) => {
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

        {/* Zone 3: Mobile Menu Trigger (Hidden on landing page, accessible on other pages) */}
        <div className="flex items-center justify-end gap-2.5">
          {currentTab !== 'home' && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="pointer-events-auto lg:hidden p-2 rounded-full text-[#F4EFE6] bg-[#242722]/60 backdrop-blur-md hover:bg-[#2E322B] border border-[#F4EFE6]/14 cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {currentTab !== 'home' && mobileMenuOpen && (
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
        </div>
      )}
    </header>
  );
};
