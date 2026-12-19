import React, { useEffect, useState } from 'react';
import { ArrowUp, MessageCircle } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { buildWhatsAppBookingUrl } from '../../utils/contact';

export const FloatingActions: React.FC = () => {
  const { hotelProfile, route, t } = useHotel();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (route === 'admin' || route === 'reception') return null;

  const whatsappUrl = buildWhatsAppBookingUrl(hotelProfile.whatsappNumber);

  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2.5">
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={t.common.backToTop}
          title={t.common.backToTop}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] shadow-lg hover:border-[var(--accent-gold)] transition-all cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" strokeWidth={1.6} />
        </button>
      )}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Inquire on WhatsApp"
        className="h-11 px-4.5 rounded-full inline-flex items-center gap-2 bg-[#1E4B38] text-[#FCFBF8] text-xs font-medium tracking-[0.04em] shadow-[0_10px_28px_rgba(22,19,17,0.28)] hover:bg-[#173B2C] hover:-translate-y-0.5 transition-all"
      >
        <MessageCircle className="w-4 h-4" strokeWidth={1.7} />
        <span className="hidden sm:inline">{t.common.whatsappHelp}</span>
      </a>
    </div>
  );
};
