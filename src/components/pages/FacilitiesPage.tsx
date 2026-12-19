import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { MediaFrame } from '../common/MediaFrame';
import { SectionHeading } from '../common/SectionHeading';

export const FacilitiesPage: React.FC = () => {
  const { facilities, openBookingModal, navigate } = useHotel();

  const visualFacilities = facilities.filter((f) => Boolean(f.imageUrl));
  const serviceFacilities = facilities.filter((f) => !f.imageUrl);

  return (
    <div className="bg-[var(--surface-canvas)] text-[var(--text-primary)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="pb-12 border-b border-[var(--border-hairline)]">
          <SectionHeading
            kicker="Hospitality & Amenities"
            title="Facilities & Experiences"
            description="An overview of dining, lounge, and everyday guest services at Haven Hotel. Items awaiting final confirmation from hotel management are clearly marked as placeholders."
          />
        </div>

        <div className="divide-y divide-[var(--border-hairline)]">
          {visualFacilities.map((item, idx) => (
            <section
              key={item.id}
              className="py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
            >
              <div className={`lg:col-span-7 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <MediaFrame
                  src={item.imageUrl!}
                  alt={item.imageAlt || item.name}
                  aspectClass="aspect-[16/10]"
                  className="rounded-3xl shadow-xl border border-[var(--border-hairline)]"
                />
              </div>
              <div className={`lg:col-span-5 ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                <p className="text-xs font-medium tracking-[0.12em] text-[var(--accent-gold-strong)]">
                  {item.category} ·{' '}
                  {item.status === 'pending_confirmation'
                    ? 'Pending confirmation'
                    : 'Listed facility'}
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl mt-2">
                  {item.name}
                </h2>
                <p className="mt-4 text-[15px] text-[var(--text-secondary)] leading-[1.75]">
                  {item.description}
                </p>
                <p className="mt-6 pt-5 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                  Service schedule: {item.hours}
                </p>
              </div>
            </section>
          ))}
        </div>

        <section className="mt-8 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-sm p-8 sm:p-12 lg:p-14">
          <SectionHeading
            kicker="Guest Support & Essentials"
            title="Additional property services."
            description="We distinguish clearly between listed core hospitality services and amenities that remain placeholders pending hotel confirmation."
          />

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10 pt-8 border-t border-[var(--border-hairline)]">
            {serviceFacilities.map((fac) => (
              <div key={fac.id} className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-serif text-2xl">{fac.name}</h3>
                  <span
                    className={`text-xs font-medium ${
                      fac.status === 'pending_confirmation'
                        ? 'text-[#8A6118]'
                        : 'text-[#2F5D46]'
                    }`}
                  >
                    {fac.status === 'pending_confirmation'
                      ? 'Pending confirmation'
                      : 'Listed service'}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-secondary)] leading-[1.7]">
                  {fac.description}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{fac.hours}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 pt-8 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[var(--text-muted)] max-w-xl leading-relaxed">
              Need to confirm parking availability, Wi-Fi speeds, airport
              pickup, or dining preferences before booking? Contact our front
              desk directly.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="text-xs font-medium border-b border-[var(--border-strong)] pb-1 cursor-pointer"
              >
                Ask Front Desk
              </button>
              <button
                type="button"
                onClick={() => openBookingModal()}
                className="px-6 py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] inline-flex items-center gap-2 cursor-pointer"
              >
                Book Your Stay
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
