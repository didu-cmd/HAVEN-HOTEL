import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { PageRoute } from '../../types/hotel';
import { Modal } from './Modal';

interface SearchResult {
  id: string;
  label: string;
  meta: string;
  action: () => void;
}

export const SmartSearchModal: React.FC = () => {
  const {
    searchOpen,
    setSearchOpen,
    rooms,
    facilities,
    offers,
    navigate,
    formatPrice,
    openBookingModal,
  } = useHotel();

  const [query, setQuery] = useState('');

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();

    const pageEntries: { label: string; meta: string; route: PageRoute }[] = [
      { label: 'Rooms & Suites', meta: 'Page · 6 categories', route: 'rooms' },
      { label: 'Facilities & Dining', meta: 'Page · Amenities & services', route: 'facilities' },
      { label: 'Special Offers & Promo Codes', meta: 'Page · Direct savings', route: 'offers' },
      { label: 'Virtual Hotel Tour', meta: 'Page · Interactive preview', route: 'tour' },
      { label: 'Photography Gallery', meta: 'Page · Full-screen lightbox', route: 'gallery' },
      { label: 'Guest Portal', meta: 'Page · Bookings & feedback', route: 'guest' },
      { label: 'Location & Directions', meta: 'Page · Geja Sefer, Lideta', route: 'location' },
      { label: 'Contact & WhatsApp', meta: 'Page · +251 91 304 7867', route: 'contact' },
    ];

    const roomEntries: SearchResult[] = rooms.map((r) => ({
      id: r.id,
      label: r.name,
      meta: `Room · ${formatPrice(r.nightlyRateUsd)}/night · Up to ${r.maxOccupancy} guests`,
      action: () => {
        setSearchOpen(false);
        navigate('room-detail', { roomSlug: r.slug });
      },
    }));

    const offerEntries: SearchResult[] = offers.map((o) => ({
      id: o.id,
      label: o.title,
      meta: `Offer · Code ${o.promoCode} · ${o.kicker}`,
      action: () => {
        setSearchOpen(false);
        openBookingModal({
          roomId: o.roomId || rooms[0].id,
          promoCode: o.promoCode,
        });
      },
    }));

    const facEntries: SearchResult[] = facilities.map((f) => ({
      id: f.id,
      label: f.name,
      meta: `Facility · ${f.category}`,
      action: () => {
        setSearchOpen(false);
        navigate('facilities');
      },
    }));

    const mappedPages: SearchResult[] = pageEntries.map((p) => ({
      id: `page-${p.route}`,
      label: p.label,
      meta: p.meta,
      action: () => {
        setSearchOpen(false);
        navigate(p.route);
      },
    }));

    const all = [...roomEntries, ...offerEntries, ...facEntries, ...mappedPages];
    if (!q) return all.slice(0, 8);
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q),
    );
  }, [query, rooms, offers, facilities, formatPrice, navigate, openBookingModal, setSearchOpen]);

  return (
    <Modal
      open={searchOpen}
      onClose={() => setSearchOpen(false)}
      maxWidthClass="max-w-xl"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[var(--border-hairline)]">
          <Search
            className="w-4 h-4 text-[var(--accent-gold)] shrink-0"
            strokeWidth={1.5}
          />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rooms, offers, facilities, or pages..."
            aria-label="Search Haven Hotel"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <span className="hidden sm:inline font-mono text-[10px] rounded-md text-[var(--text-muted)] border border-[var(--border-hairline)] px-2 py-0.5 shrink-0">
            Esc
          </span>
        </div>

        <ul className="mt-3 max-h-[360px] overflow-y-auto space-y-1">
          {results.length === 0 ? (
            <li className="py-10 text-center text-sm text-[var(--text-muted)]">
              No matching rooms or pages found for “{query}”.
            </li>
          ) : (
            results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={item.action}
                  className="w-full py-3 px-3 rounded-xl flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                >
                  <div>
                    <p className="font-serif text-lg text-[var(--text-primary)] leading-tight">
                      {item.label}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {item.meta}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-[var(--text-muted)] shrink-0"
                    strokeWidth={1.5}
                  />
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </Modal>
  );
};
