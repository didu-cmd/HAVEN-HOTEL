import React, { useState } from 'react';
import { ArrowUpRight, Moon, Phone, Sun } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { PageRoute } from '../../types/hotel';
import { buildWhatsAppBookingUrl } from '../../utils/contact';
import { Modal } from '../common/Modal';

export const Footer: React.FC = () => {
  const {
    hotelProfile,
    rooms,
    navigate,
    language,
    setLanguage,
    currency,
    setCurrency,
    theme,
    toggleTheme,
    t,
  } = useHotel();
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const navLinks: { label: string; route: PageRoute }[] = [
    { label: 'Home', route: 'home' },
    { label: t.nav.about, route: 'about' },
    { label: t.nav.rooms, route: 'rooms' },
    { label: t.nav.facilities, route: 'facilities' },
    { label: t.nav.offers, route: 'offers' },
    { label: t.nav.tour, route: 'tour' },
    { label: t.nav.gallery, route: 'gallery' },
    { label: t.nav.location, route: 'location' },
    { label: t.nav.reviews, route: 'reviews' },
    { label: t.nav.contact, route: 'contact' },
  ];

  const whatsappUrl = buildWhatsAppBookingUrl(hotelProfile.whatsappNumber);

  return (
    <footer className="bg-[#161311] text-[#EAE4D9] border-t border-white/8">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 pb-14 border-b border-white/10">
          <div className="lg:col-span-4 lg:pr-8">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-3 cursor-pointer hover:opacity-85 transition-opacity"
            >
              <span
                className="w-9 h-9 rounded-full border border-[#DFBF86]/60 text-[#DFBF86] flex items-center justify-center font-serif text-lg"
                aria-hidden="true"
              >
                H
              </span>
              <span className="font-serif text-3xl text-[#FCFBF8] font-medium tracking-[0.02em]">
                {hotelProfile.name}
              </span>
            </button>
            <p className="mt-5 text-sm text-[#B8AEA0] leading-[1.75] max-w-sm">
              {hotelProfile.tagline} Composed rooms, dining, and attentive
              personal hospitality for business and leisure stays.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs text-[#CFC5B6]">
              <button
                type="button"
                onClick={() => setLanguage(language === 'en' ? 'am' : 'en')}
                className="px-3.5 py-1.5 rounded-full border border-white/16 hover:border-[#C8A56A] transition-colors cursor-pointer"
              >
                {language === 'en' ? 'አማርኛ' : 'English'}
              </button>
              <button
                type="button"
                onClick={() => setCurrency(currency === 'USD' ? 'ETB' : 'USD')}
                className="px-3.5 py-1.5 rounded-full border border-white/16 hover:border-[#C8A56A] transition-colors cursor-pointer tabular-nums"
              >
                {currency}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-3.5 py-1.5 rounded-full border border-white/16 hover:border-[#C8A56A] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="w-3 h-3" strokeWidth={1.5} /> Dark
                  </>
                ) : (
                  <>
                    <Sun className="w-3 h-3" strokeWidth={1.5} /> Light
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DFBF86] mb-5">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm text-[#C9BFAF]">
              {navLinks.map((link) => (
                <li key={link.route}>
                  <button
                    type="button"
                    onClick={() => navigate(link.route)}
                    className="hover:text-[#FCFBF8] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DFBF86] mb-5">
              Accommodations
            </h4>
            <ul className="space-y-2.5 text-sm text-[#C9BFAF]">
              {rooms.map((room) => (
                <li key={room.id}>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('room-detail', { roomSlug: room.slug })
                    }
                    className="hover:text-[#FCFBF8] transition-colors cursor-pointer text-left"
                  >
                    {room.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DFBF86] mb-5">
              Contact & Portals
            </h4>
            <div className="space-y-3 text-sm text-[#C9BFAF] leading-relaxed">
              <p>
                {hotelProfile.address}
                <br />
                {hotelProfile.city}, {hotelProfile.country}
              </p>
              <p>
                <a
                  href={`tel:${hotelProfile.phoneRaw}`}
                  className="inline-flex items-center gap-2 text-[#FCFBF8] hover:text-[#DFBF86] transition-colors tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" strokeWidth={1.6} />
                  {hotelProfile.phoneDisplay}
                </a>
              </p>
              <div className="pt-2 flex flex-col items-start gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.04em] text-[#DFBF86] hover:text-white border-b border-[#C8A56A]/60 pb-0.5 transition-colors"
                >
                  WhatsApp Booking Inquiry
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </a>
                <div className="flex items-center gap-4 pt-1 text-xs text-[#A99E90]">
                  <a
                    href={hotelProfile.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FCFBF8] transition-colors"
                  >
                    Instagram
                  </a>
                  <a
                    href={hotelProfile.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FCFBF8] transition-colors"
                  >
                    Facebook
                  </a>
                  <a
                    href={hotelProfile.socialLinks.tripadvisor}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FCFBF8] transition-colors"
                  >
                    TripAdvisor
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('guest')}
                  className="text-xs text-[#C9BFAF] hover:text-white transition-colors cursor-pointer pt-1"
                >
                  {t.nav.guestPortal}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#9E9386]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              © {new Date().getFullYear()} {hotelProfile.name}. All rights
              reserved.
            </span>
            <span aria-hidden="true">·</span>
            <span>Developed by Novyra Labs</span>
            <span aria-hidden="true">·</span>
            <span>1 USD ≈ {hotelProfile.etbPerUsdRate} ETB (preview)</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-[#EAE4D9] transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-[#EAE4D9] transition-colors cursor-pointer"
            >
              Booking Terms
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={legalModal === 'privacy'}
        onClose={() => setLegalModal(null)}
        title="Privacy Policy"
        subtitle="Draft placeholder notice — pending final review by Haven Hotel"
        maxWidthClass="max-w-xl"
      >
        <div className="p-6 sm:p-8 space-y-4 text-sm text-[var(--text-secondary)] leading-[1.75]">
          <p>
            In this Stage 1 frontend preview, booking drafts, guest profiles,
            language, currency, and theme preferences remain solely inside your
            local browser storage. No personal information is transmitted to a
            live database or external analytics service without activation in
            Stage 2.
          </p>
        </div>
      </Modal>

      <Modal
        open={legalModal === 'terms'}
        onClose={() => setLegalModal(null)}
        title="Booking Terms & Conditions"
        subtitle="Sample draft policy — pending confirmation from hotel management"
        maxWidthClass="max-w-xl"
      >
        <div className="p-6 sm:p-8 space-y-4 text-sm text-[var(--text-secondary)] leading-[1.75]">
          <p>
            Rates in USD and ETB, promotional discount codes, check-in/check-out
            times, and cancellation windows shown in Stage 1 are editable sample
            placeholders. Reservations are confirmed only after server-side
            availability checks and front-desk approval.
          </p>
        </div>
      </Modal>
    </footer>
  );
};
