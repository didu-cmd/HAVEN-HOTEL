import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Scale } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { MediaFrame } from '../common/MediaFrame';

export const RoomDetailPage: React.FC = () => {
  const {
    rooms,
    selectedRoomSlug,
    navigate,
    formatPrice,
    openBookingModal,
    compareRoomIds,
    toggleCompareRoom,
  } = useHotel();

  const room =
    rooms.find((r) => r.slug === selectedRoomSlug) || rooms[0];

  const gallery =
    room.galleryImages && room.galleryImages.length > 0
      ? room.galleryImages
      : [
          {
            url: room.imageUrl,
            position: room.imagePosition,
            caption: room.name,
          },
        ];

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const currentImg = gallery[activeImgIdx] || gallery[0];
  const isComparing = compareRoomIds.includes(room.id);
  const relatedRooms = rooms.filter((r) => r.id !== room.id).slice(0, 3);

  return (
    <div className="bg-[var(--surface-canvas)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <button
          type="button"
          onClick={() => navigate('rooms')}
          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
          Back to All Rooms & Suites
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Interactive Room Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <MediaFrame
              src={currentImg.url}
              alt={currentImg.caption}
              objectPosition={currentImg.position}
              aspectClass="aspect-[16/10]"
              className="rounded-3xl shadow-xl border border-[var(--border-hairline)]"
            />
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>{currentImg.caption}</span>
              <span>Representative placeholder photography</span>
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 pt-1">
                {gallery.map((item, idx) => (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                      activeImgIdx === idx
                        ? 'border-[var(--accent-gold)] shadow-md'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <MediaFrame
                      src={item.url}
                      alt={item.caption}
                      objectPosition={item.position}
                      aspectClass="aspect-[4/3]"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Room Specification & Booking Panel */}
          <aside className="lg:col-span-5 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-lg p-7 sm:p-9 space-y-7">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] text-[var(--accent-gold-strong)]">
                {room.categoryLabel}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[var(--text-primary)] mt-2 leading-tight">
                {room.name}
              </h1>
              <p className="mt-4 text-sm text-[var(--text-secondary)] leading-[1.75]">
                {room.fullDescription}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-y-4 gap-x-6 py-6 border-y border-[var(--border-hairline)] text-xs">
              <div>
                <dt className="text-[var(--text-muted)] mb-1">Bed Setup</dt>
                <dd className="font-medium text-[var(--text-primary)]">
                  {room.bedConfiguration}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)] mb-1">Max Occupancy</dt>
                <dd className="font-medium text-[var(--text-primary)] tabular-nums">
                  {room.maxOccupancy} guests
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)] mb-1">Room Size</dt>
                <dd className="font-medium text-[var(--text-primary)]">
                  {room.sizeSqm}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)] mb-1">
                  Inventory (Sample)
                </dt>
                <dd className="font-medium text-[var(--text-primary)] tabular-nums">
                  {room.availableOverride
                    ? `${room.totalInventory} rooms`
                    : 'Paused'}
                </dd>
              </div>
            </dl>

            <div>
              <h2 className="font-serif text-xl text-[var(--text-primary)] mb-3">
                Included Amenities
              </h2>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                {room.amenities.map((amenity) => (
                  <li key={amenity} className="flex items-center gap-2.5">
                    <Check
                      className="w-4 h-4 text-[var(--accent-gold)] shrink-0"
                      strokeWidth={1.6}
                    />
                    <span>{amenity}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-6 border-t border-[var(--border-hairline)] space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[var(--text-muted)]">
                  Sample Nightly Rate
                </span>
                <span className="font-serif text-3xl text-[var(--text-primary)] tabular-nums">
                  {formatPrice(room.nightlyRateUsd)}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Tip: Try promo code <span className="font-mono">DIRECT15</span>{' '}
                in the booking form for a 15% sample direct-stay discount.
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => openBookingModal({ roomId: room.id })}
                  className="flex-1 py-3 px-6 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] transition-colors cursor-pointer"
                >
                  Book This Room
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompareRoom(room.id)}
                  className="py-3 px-5 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-2 hover:bg-[var(--surface-canvas)] transition-colors cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {isComparing ? 'In Compare' : 'Compare'}
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* Related rooms */}
        <section className="mt-20 pt-14 border-t border-[var(--border-hairline)]">
          <h2 className="font-serif text-3xl text-[var(--text-primary)] mb-8">
            Explore Other Categories
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {relatedRooms.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveImgIdx(0);
                  navigate('room-detail', { roomSlug: item.slug });
                }}
                className="group text-left flex flex-col rounded-3xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-sm hover:shadow-xl transition-shadow cursor-pointer"
              >
                <MediaFrame
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  objectPosition={item.imagePosition}
                  aspectClass="aspect-[4/3]"
                  imageClassName="group-hover:scale-[1.03]"
                />
                <div className="p-5 flex items-baseline justify-between gap-4">
                  <div>
                    <p className="font-serif text-xl text-[var(--text-primary)]">
                      {item.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                      {formatPrice(item.nightlyRateUsd)} / night
                    </p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-[var(--text-muted)] shrink-0 group-hover:text-[var(--text-primary)]"
                    strokeWidth={1.5}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
