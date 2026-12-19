import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  Star,
} from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { HOTEL_MEDIA } from '../../data/seedData';
import { GalleryItem } from '../../types/hotel';
import { buildWhatsAppBookingUrl } from '../../utils/contact';
import { QuickBookingBar } from '../booking/QuickBookingBar';
import { MediaFrame } from '../common/MediaFrame';
import { Modal } from '../common/Modal';
import { SectionHeading } from '../common/SectionHeading';

const GALLERY_FILTERS: ('All' | GalleryItem['category'])[] = [
  'All',
  'Rooms & Suites',
  'Dining & Lounge',
  'Architecture',
  'Bathrooms',
  'Details',
];

export const HomePage: React.FC = () => {
  const {
    hotelProfile,
    rooms,
    facilities,
    gallery,
    reviews,
    navigate,
    openBookingModal,
    formatPrice,
    compareRoomIds,
    toggleCompareRoom,
    t,
  } = useHotel();

  const [galleryFilter, setGalleryFilter] = useState<
    'All' | GalleryItem['category']
  >('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleReviews = reviews.filter((r) => r.published).slice(0, 3);
  const totalSampleRooms = useMemo(
    () => rooms.reduce((acc, r) => acc + r.totalInventory, 0),
    [rooms],
  );

  const photoFacilities = facilities.filter((f) => Boolean(f.imageUrl));
  const detailFacilities = facilities.filter((f) => !f.imageUrl);

  const filteredGallery = useMemo(() => {
    if (galleryFilter === 'All') return gallery;
    return gallery.filter((item) => item.category === galleryFilter);
  }, [gallery, galleryFilter]);

  const activeLightboxItem =
    lightboxIndex !== null ? filteredGallery[lightboxIndex] : null;

  const whatsappUrl = buildWhatsAppBookingUrl(hotelProfile.whatsappNumber);
  const mapQuery = encodeURIComponent(
    `${hotelProfile.address}, ${hotelProfile.city}, ${hotelProfile.country}`,
  );

  const scrollToProperty = () => {
    const el = document.getElementById('the-property');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      {/* 01 — HERO / WELCOME */}
      <section
        id="hero"
        className="relative min-h-[100svh] flex flex-col justify-end overflow-hidden bg-[#161311]"
      >
        <img
          src={HOTEL_MEDIA.heroArchitecture}
          alt="Haven Hotel twilight architectural facade with warm limestone and illuminated timber screens in Addis Ababa"
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#161311]/90 via-[#161311]/45 to-[#161311]/40"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[1360px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-36 pb-8 sm:pb-12">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#DFBF86] mb-5">
              01 · {hotelProfile.address} · {t.hero.kickerSuffix}
            </p>
            <h1 className="font-serif text-[46px] sm:text-6xl lg:text-[78px] font-normal text-[#FCFBF8] leading-[1.02] tracking-[-0.02em]">
              {hotelProfile.heroTitle}
            </h1>
            <p className="mt-6 text-base sm:text-[18px] text-[#EDE7DC] leading-[1.7] max-w-xl font-normal">
              {hotelProfile.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => openBookingModal()}
                className="px-7 py-3.5 rounded-full bg-[#FCFBF8] text-[#1D1916] text-[13px] font-semibold tracking-[0.04em] hover:bg-[#EFEBE3] shadow-xl transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                {t.nav.bookNow}
                <ArrowRight className="w-4 h-4" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={scrollToProperty}
                className="px-7 py-3.5 rounded-full border border-white/45 bg-white/10 backdrop-blur-sm text-[#FCFBF8] text-[13px] font-medium tracking-[0.04em] hover:bg-white/20 transition-all cursor-pointer"
              >
                {t.hero.exploreMore}
              </button>
            </div>
          </div>

          <div className="mt-10 sm:mt-14">
            <QuickBookingBar />
            <p className="mt-3 text-[11px] text-[#D8CFC0]/85 text-center sm:text-left">
              Stage 1 local preview · Sample rates shown in USD & ETB ·
              Representative photography pending final property shoot
            </p>
          </div>
        </div>
      </section>

      {/* 02 — THE PROPERTY */}
      <section
        id="the-property"
        className="py-20 sm:py-28 lg:py-32 bg-[var(--surface-canvas)] border-b border-[var(--border-hairline)]"
      >
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-5">
            <SectionHeading
              kicker="02 · The Property"
              title={hotelProfile.introHeading}
              description={hotelProfile.introBody}
            />

            <div className="mt-9 grid grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)]">
                <p className="font-serif text-3xl text-[var(--text-primary)] tabular-nums">
                  {rooms.length}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Distinct room categories
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)]">
                <p className="font-serif text-3xl text-[var(--text-primary)] tabular-nums">
                  {totalSampleRooms}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Sample inventory (est.)
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] col-span-2 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-strong)]">
                    Direct Front Desk
                  </p>
                  <p className="text-sm font-medium text-[var(--text-primary)] mt-1 tabular-nums">
                    {hotelProfile.phoneDisplay}
                  </p>
                </div>
                <p className="text-xs text-[var(--text-muted)] text-right">
                  {hotelProfile.address}
                  <br />
                  {hotelProfile.city}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate('about')}
                className="px-6 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.05em] hover:bg-[var(--btn-primary-hover)] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                Discover More
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={() => navigate('tour')}
                className="px-5 py-3 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                {t.hero.virtualTour}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="group rounded-3xl overflow-hidden shadow-2xl border border-[var(--border-hairline)]">
              <MediaFrame
                src={HOTEL_MEDIA.heroLobby}
                alt="Representative photograph of Haven Hotel main arrival lobby and lounge in warm travertine and walnut"
                aspectClass="aspect-[4/3]"
                imageClassName="group-hover:scale-[1.03]"
              />
            </div>
            <p className="mt-3 text-[11px] text-[var(--text-muted)] text-right">
              Arrival lobby concept · Representative placeholder photograph
            </p>
          </div>
        </div>
      </section>

      {/* 03 — ACCOMMODATIONS (ALL 6 UNIQUE ROOM CATEGORIES) */}
      <section
        id="accommodations"
        className="py-20 sm:py-28 lg:py-32 bg-[var(--surface-ivory)] border-b border-[var(--border-hairline)]"
      >
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16 lg:mb-20">
            <SectionHeading
              kicker="03 · Accommodations"
              title="Six restful categories crafted for quiet stays."
              description="Each room pairs natural timber, crisp linens, and daylight with straightforward hospitality. Nightly rates and dimensions shown are editable Stage 1 samples."
            />
            <button
              type="button"
              onClick={() => navigate('rooms')}
              className="self-start md:self-auto px-5 py-2.5 rounded-full border border-[var(--border-strong)] text-xs font-semibold tracking-[0.04em] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              Filter & Compare All
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
            </button>
          </div>

          <div className="space-y-20 lg:space-y-28">
            {rooms.map((room, idx) => {
              const reversed = idx % 2 === 1;
              const isComparing = compareRoomIds.includes(room.id);

              return (
                <article
                  key={room.id}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center"
                >
                  <div
                    className={`lg:col-span-7 ${
                      reversed ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        navigate('room-detail', { roomSlug: room.slug })
                      }
                      className="group relative block w-full rounded-3xl overflow-hidden shadow-xl border border-[var(--border-hairline)] text-left cursor-pointer"
                    >
                      <MediaFrame
                        src={room.imageUrl}
                        alt={room.imageAlt}
                        aspectClass="aspect-[4/3]"
                        objectPosition={room.imagePosition}
                        imageClassName="group-hover:scale-[1.03]"
                      />
                      <span className="absolute top-4 left-4 px-3.5 py-1 rounded-full bg-[#161311]/72 backdrop-blur-sm text-[#FCFBF8] text-[11px] font-medium tracking-[0.06em]">
                        {String(idx + 1).padStart(2, '0')} · {room.categoryLabel}
                      </span>
                    </button>
                  </div>

                  <div
                    className={`lg:col-span-5 ${
                      reversed ? 'lg:order-1 lg:pr-4' : 'lg:order-2 lg:pl-4'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold-strong)] mb-2.5">
                      {room.categoryLabel}
                    </p>
                    <h3 className="font-serif text-3xl sm:text-4xl font-normal text-[var(--text-primary)] leading-tight">
                      {room.name}
                    </h3>
                    <p className="mt-4 text-[15px] text-[var(--text-muted)] leading-[1.75]">
                      {room.shortDescription}
                    </p>

                    <div className="mt-6 flex flex-wrap items-baseline gap-2 pb-6 border-b border-[var(--border-hairline)]">
                      <span className="font-serif text-3xl text-[var(--text-primary)] tabular-nums">
                        {formatPrice(room.nightlyRateUsd)}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        {t.common.perNightSample}
                      </span>
                    </div>

                    <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                      <div>
                        <dt className="text-[var(--text-muted)]">Occupancy</dt>
                        <dd className="font-medium text-[var(--text-primary)] mt-0.5 tabular-nums">
                          Up to {room.maxOccupancy} guests
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)]">Bedding</dt>
                        <dd className="font-medium text-[var(--text-primary)] mt-0.5">
                          {room.bedConfiguration}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)]">Space</dt>
                        <dd className="font-medium text-[var(--text-primary)] mt-0.5">
                          {room.sizeSqm}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)]">Status</dt>
                        <dd className="font-medium text-[var(--text-primary)] mt-0.5 tabular-nums">
                          {room.availableOverride
                            ? `${room.totalInventory} sample units`
                            : 'Waitlist preview'}
                        </dd>
                      </div>
                    </dl>

                    <ul className="mt-5 space-y-1.5">
                      {room.amenities.slice(0, 3).map((amenity) => (
                        <li
                          key={amenity}
                          className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"
                        >
                          <Check
                            className="w-3.5 h-3.5 text-[var(--accent-gold-strong)] shrink-0"
                            strokeWidth={1.8}
                          />
                          <span>{amenity}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openBookingModal({ roomId: room.id })}
                        className="px-6 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] transition-colors cursor-pointer"
                      >
                        {t.booking.bookThisRoom}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate('room-detail', { roomSlug: room.slug })
                        }
                        className="px-5 py-3 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                      >
                        {t.common.viewDetails}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCompareRoom(room.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                          isComparing
                            ? 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold-strong)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Scale className="w-3.5 h-3.5" strokeWidth={1.6} />
                        {isComparing ? t.common.comparing : t.common.compare}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 04 — FACILITIES & EXPERIENCES (DEEP ESPRESSO CONTRAST BAND) */}
      <section className="py-20 sm:py-28 lg:py-32 bg-[#161311] text-[#F5F1EA]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 lg:mb-16">
            <SectionHeading
              light
              kicker="04 · Facilities & Experiences"
              title="Everyday hospitality framed with calm intention."
              description="From morning coffee and evening lounge service to front-desk guidance, every space prioritizes comfort. Items marked pending await final confirmation from Haven Hotel."
            />
            <button
              type="button"
              onClick={() => navigate('facilities')}
              className="self-start md:self-auto px-5 py-2.5 rounded-full border border-white/25 text-xs font-medium text-[#FCFBF8] hover:bg-white/10 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              All Facilities
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {photoFacilities.map((facility) => (
              <article
                key={facility.id}
                className="group rounded-3xl overflow-hidden bg-[#1F1B18] border border-white/10 flex flex-col"
              >
                <div className="overflow-hidden">
                  <MediaFrame
                    src={facility.imageUrl!}
                    alt={facility.imageAlt || facility.name}
                    aspectClass="aspect-[4/3]"
                    imageClassName="group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-6 sm:p-7 flex flex-col flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DFBF86]">
                    {facility.category}
                  </p>
                  <h3 className="mt-2 font-serif text-2xl sm:text-[26px] text-[#FCFBF8] leading-tight">
                    {facility.name}
                  </h3>
                  <p className="mt-3 text-sm text-[#CEC5B8] leading-[1.7] flex-1">
                    {facility.description}
                  </p>
                  {facility.hours && (
                    <p className="mt-5 pt-4 border-t border-white/10 text-xs text-[#B3A89A] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#DFBF86]" strokeWidth={1.6} />
                      {facility.hours}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {detailFacilities.map((item) => (
              <div
                key={item.id}
                className="p-6 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="font-serif text-xl text-[#FCFBF8]">
                      {item.name}
                    </h4>
                    <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-white/10 text-[#DFBF86] whitespace-nowrap">
                      {item.status === 'pending_confirmation'
                        ? 'Pending'
                        : 'Listed'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs text-[#C6BCB0] leading-relaxed">
                    {item.description}
                  </p>
                </div>
                {item.hours && (
                  <p className="mt-4 text-[11px] text-[#9E9386]">{item.hours}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 05 — DINING */}
      <section
        id="dining"
        className="py-20 sm:py-28 lg:py-32 bg-[var(--surface-canvas)] border-b border-[var(--border-hairline)] scroll-mt-20"
      >
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-5">
            <div className="sm:col-span-7 group rounded-3xl overflow-hidden shadow-xl border border-[var(--border-hairline)]">
              <MediaFrame
                src={HOTEL_MEDIA.diningCulinary}
                alt="Representative photograph of Haven Hotel morning coffee and breakfast table"
                aspectClass="aspect-[4/5]"
                imageClassName="group-hover:scale-[1.03]"
              />
            </div>
            <div className="sm:col-span-5 flex flex-col gap-5 sm:pt-10">
              <div className="group rounded-3xl overflow-hidden shadow-xl border border-[var(--border-hairline)]">
                <MediaFrame
                  src={HOTEL_MEDIA.diningLounge}
                  alt="Representative photograph of Haven Hotel evening dining bar and lounge"
                  aspectClass="aspect-[4/3]"
                  imageClassName="group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6 rounded-2xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold-strong)]">
                  Sample Service Hours
                </p>
                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Morning Coffee</dt>
                    <dd className="font-medium tabular-nums">06:30 – 10:30</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">All-Day Dining</dt>
                    <dd className="font-medium tabular-nums">12:00 – 21:30</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Evening Lounge</dt>
                    <dd className="font-medium tabular-nums">17:00 – 22:30</dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                  Editable placeholders — confirm hours with reception.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SectionHeading
              kicker="05 · Dining"
              title="From morning Ethiopian coffee to unhurried evenings."
              description="Our dining room and bar lounge bring warmth to every part of the day — quiet breakfasts before meetings, light afternoon breaks, and composed evening meals under soft brass light."
            />
            <p className="mt-5 text-sm text-[var(--text-muted)] leading-[1.75]">
              Whether you are staying in-house or hosting a colleague for tea,
              advance inquiries for group tables or dietary requests can be
              arranged directly with our reception desk or WhatsApp concierge.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate('facilities')}
                className="px-6 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] transition-colors cursor-pointer"
              >
                Dining & Lounge Details
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors inline-flex items-center gap-1.5"
              >
                Table Inquiry
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.6} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 06 — LOCATION & EXPLORE ADDIS ABABA */}
      <section
        id="explore"
        className="py-20 sm:py-28 lg:py-32 bg-[var(--surface-ivory)] border-b border-[var(--border-hairline)] scroll-mt-20"
      >
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-5">
            <SectionHeading
              kicker="06 · Location & Explore Addis Ababa"
              title="Positioned in Geja Sefer, Lideta."
              description="Connected to central Addis Ababa’s business corridors, everyday cafés, and cultural neighborhoods, Haven Hotel offers an easy starting point for city travel."
            />

            <div className="mt-7 space-y-4">
              <div className="p-5 rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-hairline)] flex items-start gap-3.5">
                <MapPin
                  className="w-4 h-4 text-[var(--accent-gold-strong)] mt-0.5 shrink-0"
                  strokeWidth={1.7}
                />
                <div className="text-sm">
                  <p className="font-semibold text-[var(--text-primary)]">
                    {hotelProfile.address}
                  </p>
                  <p className="text-[var(--text-muted)] text-xs mt-0.5">
                    {hotelProfile.district}, {hotelProfile.city},{' '}
                    {hotelProfile.country}
                  </p>
                </div>
              </div>
              <div className="p-5 rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-hairline)] flex items-start gap-3.5">
                <Compass
                  className="w-4 h-4 text-[var(--accent-gold-strong)] mt-0.5 shrink-0"
                  strokeWidth={1.7}
                />
                <div className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Exact drive times to Bole International Airport, African
                  Union, and nearby landmarks are intentionally omitted until
                  verified directly by Haven Hotel management.
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] transition-colors inline-flex items-center gap-1.5"
              >
                Open Directions
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.7} />
              </a>
              <button
                type="button"
                onClick={() => navigate('location')}
                className="px-5 py-3 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                Full Location Guide
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl overflow-hidden shadow-xl border border-[var(--border-hairline)] aspect-[16/10] bg-[var(--surface-subtle)]">
              <iframe
                title="Haven Hotel Location — Geja Sefer, Lideta, Addis Ababa"
                src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 07 — VISUAL ARCHIVE */}
      <section className="py-20 sm:py-28 lg:py-32 bg-[var(--surface-canvas)] border-b border-[var(--border-hairline)]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <SectionHeading
              kicker="07 · Visual Archive"
              title="Spaces, light, and material quietude."
              description="Representative photography across our accommodations, architecture, dining rooms, and interior details. Click any frame for full-screen view."
            />
            <button
              type="button"
              onClick={() => navigate('gallery')}
              className="self-start lg:self-auto px-5 py-2.5 rounded-full border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              Open Full Gallery
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mb-10">
            {GALLERY_FILTERS.map((cat) => {
              const active = galleryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setGalleryFilter(cat);
                    setLightboxIndex(null);
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                      : 'bg-[var(--surface-ivory)] border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredGallery.slice(0, 8).map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className={`group relative rounded-2xl overflow-hidden shadow-md border border-[var(--border-hairline)] text-left cursor-pointer ${
                  idx === 0 || idx === 5 ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <MediaFrame
                  src={item.imageUrl}
                  alt={item.title}
                  aspectClass={
                    idx === 0 || idx === 5 ? 'aspect-[16/10]' : 'aspect-[4/3]'
                  }
                  objectPosition={item.imagePosition}
                  imageClassName="group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#161311]/75 via-transparent to-transparent opacity-85 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-3.5 left-4 right-4 text-[#FCFBF8]">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#DFBF86]">
                    {item.category}
                  </p>
                  <p className="font-serif text-lg leading-tight mt-0.5">
                    {item.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 08 — GUEST EXPERIENCES */}
      <section className="py-20 sm:py-28 bg-[var(--surface-ivory)]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <SectionHeading
              kicker="08 · Guest Experiences"
              title="Notes from our guests."
              description="Editable sample entries prepared for Stage 1 preview. Authentic guest reviews will be published once collected directly."
            />
            <button
              type="button"
              onClick={() => navigate('reviews')}
              className="self-start sm:self-auto text-xs font-semibold text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent-gold-strong)] cursor-pointer whitespace-nowrap"
            >
              Read or Share Feedback
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {visibleReviews.map((review) => (
              <figure
                key={review.id}
                className="p-7 rounded-3xl bg-[var(--surface-canvas)] border border-[var(--border-hairline)] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < review.rating
                              ? 'fill-[var(--accent-gold)] text-[var(--accent-gold)]'
                              : 'text-[var(--border-strong)]'
                          }`}
                          strokeWidth={1.5}
                        />
                      ))}
                    </div>
                    {review.isPlaceholder && (
                      <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--text-muted)]">
                        Sample
                      </span>
                    )}
                  </div>
                  <blockquote className="font-serif text-[22px] text-[var(--text-primary)] leading-[1.4]">
                    “{review.quote}”
                  </blockquote>
                </div>
                <figcaption className="mt-7 pt-4 border-t border-[var(--border-hairline)]">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {review.guestName}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {review.stayLabel}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 09 — FINAL RESERVATION SECTION */}
      <section className="relative py-24 sm:py-32 lg:py-36 overflow-hidden bg-[#161311]">
        <img
          src={HOTEL_MEDIA.heroLobby}
          alt="Haven Hotel serene arrival hall backdrop"
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#161311]/92 via-[#161311]/70 to-[#161311]/75"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-2xl mx-auto px-6 text-center text-[#FCFBF8]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#DFBF86] mb-4">
            09 · {t.sections.ctaKicker}
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08]">
            {t.sections.ctaTitle}
          </h2>
          <p className="mt-5 text-[15px] text-[#E4DDD2] leading-[1.75] max-w-lg mx-auto">
            Direct inquiries receive prompt front-desk assistance by phone or
            WhatsApp. Enjoy calm comfort in {hotelProfile.address},{' '}
            {hotelProfile.city}.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => openBookingModal()}
              className="px-8 py-4 rounded-full bg-[#FCFBF8] text-[#1D1916] text-[13px] font-semibold tracking-[0.04em] hover:bg-[#EFEBE3] shadow-2xl transition-all cursor-pointer"
            >
              {t.nav.bookNow}
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-7 py-4 rounded-full border border-white/40 bg-white/10 backdrop-blur-sm text-[#FCFBF8] text-[13px] font-medium tracking-[0.04em] hover:bg-white/20 transition-all inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.7} />
              WhatsApp Concierge
            </a>
            <a
              href={`tel:${hotelProfile.phoneRaw}`}
              className="px-6 py-4 rounded-full text-xs font-medium text-[#E4DDD2] hover:text-white inline-flex items-center gap-2 tabular-nums"
            >
              <Phone className="w-3.5 h-3.5" strokeWidth={1.6} />
              {hotelProfile.phoneDisplay}
            </a>
          </div>
        </div>
      </section>

      {/* Lightbox Modal for Section 07 Visual Archive */}
      <Modal
        open={Boolean(activeLightboxItem)}
        onClose={() => setLightboxIndex(null)}
        maxWidthClass="max-w-5xl"
      >
        {activeLightboxItem && lightboxIndex !== null && (
          <div className="bg-[#161311] text-[#FCFBF8] rounded-3xl overflow-hidden">
            <div className="relative">
              <img
                src={activeLightboxItem.imageUrl}
                alt={activeLightboxItem.title}
                style={{
                  objectPosition: activeLightboxItem.imagePosition || 'center',
                }}
                className="w-full max-h-[72vh] object-cover"
              />
              {filteredGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + filteredGallery.length) %
                          filteredGallery.length,
                      )
                    }
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#161311]/75 backdrop-blur-sm text-white flex items-center justify-center hover:bg-[#161311] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" strokeWidth={1.6} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex + 1) % filteredGallery.length,
                      )
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#161311]/75 backdrop-blur-sm text-white flex items-center justify-center hover:bg-[#161311] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" strokeWidth={1.6} />
                  </button>
                </>
              )}
            </div>
            <div className="px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DFBF86]">
                  {activeLightboxItem.category}
                </p>
                <h4 className="font-serif text-2xl mt-0.5">
                  {activeLightboxItem.title}
                </h4>
                <p className="text-xs text-[#CFC5B6] mt-1">
                  {activeLightboxItem.caption}
                </p>
              </div>
              <span className="font-mono text-xs text-[#A99E90] shrink-0">
                {lightboxIndex + 1} / {filteredGallery.length}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
