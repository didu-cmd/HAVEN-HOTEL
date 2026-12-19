import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Scale } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { MediaFrame } from '../common/MediaFrame';
import { SectionHeading } from '../common/SectionHeading';

export const RoomsPage: React.FC = () => {
  const {
    rooms,
    openBookingModal,
    formatPrice,
    navigate,
    compareRoomIds,
    toggleCompareRoom,
    t,
  } = useHotel();

  const [guestFilter, setGuestFilter] = useState<'all' | 'solo' | 'couple' | 'family'>('all');
  const [selectedAmenity, setSelectedAmenity] = useState<string>('all');

  const amenityOptions = useMemo(() => {
    const counts = new Map<string, number>();
    rooms.forEach((r) =>
      r.amenities.forEach((a) => counts.set(a, (counts.get(a) || 0) + 1)),
    );
    return Array.from(counts.keys()).slice(0, 6);
  }, [rooms]);

  const filteredRooms = rooms.filter((room) => {
    const matchGuest =
      guestFilter === 'solo'
        ? room.maxOccupancy === 1
        : guestFilter === 'couple'
          ? room.maxOccupancy >= 2 && room.maxOccupancy <= 3
          : guestFilter === 'family'
            ? room.maxOccupancy >= 3
            : true;
    const matchAmenity =
      selectedAmenity === 'all' || room.amenities.includes(selectedAmenity);
    return matchGuest && matchAmenity;
  });

  return (
    <div className="bg-[var(--surface-canvas)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8 border-b border-[var(--border-hairline)]">
          <SectionHeading
            kicker={t.sections.roomsKicker}
            title={t.nav.rooms}
            description="Six distinct room categories tailored to solo visits, couples, executive stays, and family travel. Compare up to three categories or open any room detail page."
          />

          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] self-start"
            role="tablist"
            aria-label="Filter rooms by occupancy"
          >
            {[
              { id: 'all', label: 'All Rooms' },
              { id: 'solo', label: 'Solo' },
              { id: 'couple', label: 'Double & Twin' },
              { id: 'family', label: 'Suites & Family' },
            ].map((tab) => {
              const active = guestFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setGuestFilter(tab.id as typeof guestFilter)}
                  className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Amenities filter bar */}
        <div className="py-5 border-b border-[var(--border-hairline)] flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[var(--text-muted)] mr-1">Filter by amenity:</span>
          <button
            type="button"
            onClick={() => setSelectedAmenity('all')}
            className={`px-3.5 py-1.5 rounded-full border cursor-pointer transition-colors ${
              selectedAmenity === 'all'
                ? 'border-[var(--accent-gold)] text-[var(--text-primary)] bg-[var(--surface-subtle)] font-medium'
                : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Any
          </button>
          {amenityOptions.map((amenity) => (
            <button
              key={amenity}
              type="button"
              onClick={() => setSelectedAmenity(amenity)}
              className={`px-3.5 py-1.5 rounded-full border cursor-pointer transition-colors ${
                selectedAmenity === amenity
                  ? 'border-[var(--accent-gold)] text-[var(--text-primary)] bg-[var(--surface-subtle)] font-medium'
                  : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {amenity}
            </button>
          ))}
        </div>

        {/* Varied editorial showcase */}
        <div className="divide-y divide-[var(--border-hairline)]">
          {filteredRooms.length === 0 ? (
            <div className="py-20 text-center text-sm text-[var(--text-muted)]">
              No rooms match your selected filters. Try clearing the amenity filter.
            </div>
          ) : (
            filteredRooms.map((room, index) => {
              const reversed = index % 2 === 1;
              const isHeroSuite = room.nightlyRateUsd >= 90;
              const isComparing = compareRoomIds.includes(room.id);

              return (
                <article
                  key={room.id}
                  className="py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-stretch"
                >
                  <div
                    className={`lg:col-span-7 ${reversed ? 'lg:order-2' : 'lg:order-1'}`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        navigate('room-detail', { roomSlug: room.slug })
                      }
                      className="block w-full h-full rounded-3xl overflow-hidden shadow-xl border border-[var(--border-hairline)] cursor-pointer group"
                    >
                      <MediaFrame
                        src={room.imageUrl}
                        alt={room.imageAlt}
                        objectPosition={room.imagePosition}
                        aspectClass={isHeroSuite ? 'aspect-[16/10]' : 'aspect-[4/3]'}
                        imageClassName="group-hover:scale-[1.03]"
                        className="h-full"
                      />
                    </button>
                  </div>

                  <div
                    className={`lg:col-span-5 flex flex-col justify-between ${
                      reversed ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[var(--accent-gold-strong)]">
                        <span>{String(index + 1).padStart(2, '0')}.</span>
                        <span>{room.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>Placeholder photo</span>
                      </div>

                      <h2 className="font-serif text-3xl sm:text-4xl text-[var(--text-primary)] mt-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate('room-detail', { roomSlug: room.slug })
                          }
                          className="hover:text-[var(--accent-gold-strong)] transition-colors text-left cursor-pointer"
                        >
                          {room.name}
                        </button>
                      </h2>

                      <p className="mt-4 text-[15px] text-[var(--text-secondary)] leading-[1.75]">
                        {room.shortDescription}
                      </p>

                      <dl className="mt-7 pt-5 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-y-4 gap-x-6 text-xs">
                        <div>
                          <dt className="text-[var(--text-muted)] mb-1">Bed Setup</dt>
                          <dd className="text-[var(--text-primary)] font-medium">
                            {room.bedConfiguration}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[var(--text-muted)] mb-1">Max Occupancy</dt>
                          <dd className="text-[var(--text-primary)] font-medium tabular-nums">
                            {room.maxOccupancy} guest{room.maxOccupancy > 1 ? 's' : ''}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[var(--text-muted)] mb-1">Floor Area</dt>
                          <dd className="text-[var(--text-primary)] font-medium tabular-nums">
                            {room.sizeSqm}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[var(--text-muted)] mb-1">
                            Inventory (Sample)
                          </dt>
                          <dd className="text-[var(--text-primary)] font-medium tabular-nums">
                            {room.availableOverride
                              ? `${room.totalInventory} rooms`
                              : 'Paused'}
                          </dd>
                        </div>
                      </dl>

                      <ul className="mt-6 space-y-1.5 text-xs text-[var(--text-muted)]">
                        {room.amenities.slice(0, 3).map((amenity) => (
                          <li key={amenity} className="flex items-center gap-2">
                            <Check
                              className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0"
                              strokeWidth={1.6}
                            />
                            <span>{amenity}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8 pt-6 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="font-serif text-3xl text-[var(--text-primary)] tabular-nums">
                          {formatPrice(room.nightlyRateUsd)}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] ml-1.5">
                          {t.common.perNightSample}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleCompareRoom(room.id)}
                          className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                            isComparing
                              ? 'text-[var(--accent-gold-strong)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Scale className="w-3.5 h-3.5" strokeWidth={1.5} />
                          {isComparing ? t.common.comparing : t.common.compare}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigate('room-detail', { roomSlug: room.slug })
                          }
                          className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                        >
                          {t.common.viewDetails}
                        </button>
                        <button
                          type="button"
                          onClick={() => openBookingModal({ roomId: room.id })}
                          className="px-6 py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          {t.booking.bookThisRoom}
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
