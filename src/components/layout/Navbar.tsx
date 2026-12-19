import React, { useEffect, useState } from 'react';
import { Lock, Menu, Moon, Search, Sun, User, X } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { PageRoute } from '../../types/hotel';

interface NavEntry {
  id: string;
  label: string;
  route?: PageRoute;
  sectionId?: string;
}

export const Navbar: React.FC = () => {
  const {
    route,
    navigate,
    hotelProfile,
    openBookingModal,
    t,
    language,
    setLanguage,
    currency,
    setCurrency,
    theme,
    toggleTheme,
    setSearchOpen,
    guestUser,
  } = useHotel();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isTransparentHero = route === 'home' && !scrolled && !mobileMenuOpen;

  const primaryNav: NavEntry[] = [
    { id: 'about', label: t.nav.about, route: 'about' },
    { id: 'rooms', label: t.nav.rooms, route: 'rooms' },
    { id: 'facilities', label: t.nav.facilities, route: 'facilities' },
    { id: 'dining', label: t.nav.dining, sectionId: 'dining' },
    { id: 'explore', label: t.nav.explore, sectionId: 'explore' },
    { id: 'gallery', label: t.nav.gallery, route: 'gallery' },
    { id: 'contact', label: t.nav.contact, route: 'contact' },
  ];

  const mobileSecondaryNav: { label: string; route: PageRoute }[] = [
    { label: t.nav.offers, route: 'offers' },
    { label: t.nav.tour, route: 'tour' },
    { label: t.nav.location, route: 'location' },
    { label: t.nav.reviews, route: 'reviews' },
    { label: t.nav.guestPortal, route: 'guest' },
    { label: t.nav.receptionPortal, route: 'reception' },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleNavClick = (entry: NavEntry) => {
    setMobileMenuOpen(false);
    if (entry.sectionId) {
      if (route !== 'home') {
        navigate('home');
        window.setTimeout(() => scrollToSection(entry.sectionId!), 260);
      } else {
        scrollToSection(entry.sectionId);
      }
      return;
    }
    if (entry.route) {
      navigate(entry.route);
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isTransparentHero
          ? 'bg-gradient-to-b from-[#161311]/75 via-[#161311]/35 to-transparent text-[#FCFBF8]'
          : 'bg-[var(--surface-ivory)]/92 backdrop-blur-md border-b border-[var(--border-hairline)] text-[var(--text-primary)] shadow-[0_4px_24px_rgba(22,19,17,0.05)]'
      }`}
    >
      {/* Subtle utility bar on desktop when unscrolled */}
      {!scrolled && (
        <div
          className={`hidden lg:block border-b text-[11px] ${
            isTransparentHero
              ? 'border-white/12 text-[#ECE5D8]'
              : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
          }`}
        >
          <div className="max-w-[1360px] mx-auto px-10 xl:px-12 h-8 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('reception')}
                className="inline-flex items-center gap-1.5 hover:opacity-100 opacity-85 transition-opacity cursor-pointer"
              >
                <Lock className="w-3 h-3" strokeWidth={1.6} />
                <span>{t.nav.receptionPortal}</span>
              </button>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <button
                type="button"
                onClick={() => navigate('offers')}
                className="hover:opacity-100 opacity-85 transition-opacity cursor-pointer"
              >
                {t.nav.offers}
              </button>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <button
                type="button"
                onClick={() => navigate('tour')}
                className="hover:opacity-100 opacity-85 transition-opacity cursor-pointer"
              >
                {t.nav.tour}
              </button>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <button
                type="button"
                onClick={() => navigate('reviews')}
                className="hover:opacity-100 opacity-85 transition-opacity cursor-pointer"
              >
                {t.nav.reviews}
              </button>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-1.5 hover:opacity-100 opacity-85 cursor-pointer"
                aria-label="Open smart search"
              >
                <Search className="w-3 h-3" strokeWidth={1.6} />
                <span>{t.nav.search}</span>
              </button>

              <span aria-hidden="true" className="opacity-40">
                ·
              </span>

              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`cursor-pointer ${
                    language === 'en'
                      ? 'font-semibold underline underline-offset-4'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  EN
                </button>
                <span className="opacity-40">/</span>
                <button
                  type="button"
                  onClick={() => setLanguage('am')}
                  className={`cursor-pointer ${
                    language === 'am'
                      ? 'font-semibold underline underline-offset-4'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  አማ
                </button>
              </div>

              <span aria-hidden="true" className="opacity-40">
                ·
              </span>

              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`cursor-pointer ${
                    currency === 'USD'
                      ? 'font-semibold underline underline-offset-4'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  USD
                </button>
                <span className="opacity-40">/</span>
                <button
                  type="button"
                  onClick={() => setCurrency('ETB')}
                  className={`cursor-pointer ${
                    currency === 'ETB'
                      ? 'font-semibold underline underline-offset-4'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  ETB
                </button>
              </div>

              <span aria-hidden="true" className="opacity-40">
                ·
              </span>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === 'light'
                    ? 'Switch to dark mode'
                    : 'Switch to light mode'
                }
                className="inline-flex items-center gap-1 hover:opacity-100 opacity-85 cursor-pointer"
              >
                {theme === 'light' ? (
                  <Moon className="w-3 h-3" strokeWidth={1.6} />
                ) : (
                  <Sun className="w-3 h-3" strokeWidth={1.6} />
                )}
              </button>

              <span aria-hidden="true" className="opacity-40">
                ·
              </span>

              <button
                type="button"
                onClick={() => navigate('guest')}
                className="inline-flex items-center gap-1.5 hover:opacity-100 opacity-85 cursor-pointer"
              >
                <User className="w-3 h-3" strokeWidth={1.6} />
                <span>
                  {guestUser ? guestUser.fullName.split(' ')[0] : t.nav.guestPortal}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Navigation Row */}
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-10 xl:px-12 h-16 md:h-[74px] flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            navigate('home');
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-80"
        >
          <span
            className={`w-7 h-7 rounded-full border flex items-center justify-center font-serif text-sm font-medium ${
              isTransparentHero
                ? 'border-[#DFBF86]/70 text-[#DFBF86]'
                : 'border-[var(--accent-gold)] text-[var(--accent-gold-strong)]'
            }`}
            aria-hidden="true"
          >
            H
          </span>
          <span className="font-serif text-[22px] sm:text-2xl font-medium tracking-[0.02em]">
            {hotelProfile.name}
          </span>
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-7"
        >
          {primaryNav.map((entry) => {
            const active =
              (entry.route && route === entry.route) ||
              (entry.route === 'rooms' && route === 'room-detail');
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => handleNavClick(entry)}
                className={`relative py-1 text-[13px] font-medium tracking-[0.03em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isTransparentHero
                    ? active
                      ? 'text-white'
                      : 'text-[#F2ECE2]/90 hover:text-white'
                    : active
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {entry.label}
                {active && (
                  <span
                    className={`absolute left-1/2 -translate-x-1/2 -bottom-1 w-1 h-1 rounded-full ${
                      isTransparentHero
                        ? 'bg-[#DFBF86]'
                        : 'bg-[var(--accent-gold)]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              openBookingModal();
            }}
            className={`hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full text-[12px] font-semibold tracking-[0.05em] whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 ${
              isTransparentHero
                ? 'bg-[#FCFBF8] text-[#1D1916] hover:bg-[#EFEBE3] shadow-lg'
                : 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] shadow-sm'
            }`}
          >
            {t.nav.bookNow}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className={`lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full cursor-pointer transition-colors ${
              isTransparentHero
                ? 'hover:bg-white/10'
                : 'hover:bg-[var(--surface-subtle)]'
            }`}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.6} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            )}
          </button>
        </div>
      </div>

      {/* Rounded Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[var(--surface-ivory)] text-[var(--text-primary)] border-t border-[var(--border-hairline)] px-6 py-6 max-h-[85vh] overflow-y-auto shadow-2xl rounded-b-3xl">
          <nav className="flex flex-col divide-y divide-[var(--border-hairline)]">
            {primaryNav.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => handleNavClick(entry)}
                className={`py-3 text-left font-serif text-2xl transition-colors cursor-pointer ${
                  entry.route && route === entry.route
                    ? 'text-[var(--accent-gold-strong)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {entry.label}
              </button>
            ))}
          </nav>

          <div className="mt-4 pt-4 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-y-2 gap-x-4">
            {mobileSecondaryNav.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(item.route);
                }}
                className="text-left text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] py-1.5 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLanguage(language === 'en' ? 'am' : 'en')}
                className="px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] cursor-pointer hover:bg-[var(--surface-subtle)]"
              >
                {language === 'en' ? 'አማርኛ' : 'English'}
              </button>
              <button
                type="button"
                onClick={() => setCurrency(currency === 'USD' ? 'ETB' : 'USD')}
                className="px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] cursor-pointer hover:bg-[var(--surface-subtle)]"
              >
                {currency}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--surface-subtle)]"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="w-3.5 h-3.5" strokeWidth={1.5} /> Dark
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5" strokeWidth={1.5} /> Light
                  </>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSearchOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-[var(--text-muted)] cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" strokeWidth={1.5} />
              {t.nav.search}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              openBookingModal();
            }}
            className="mt-5 w-full py-3.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-sm font-semibold tracking-[0.04em] cursor-pointer shadow-md"
          >
            {t.nav.bookNow}
          </button>
        </div>
      )}
    </header>
  );
};
