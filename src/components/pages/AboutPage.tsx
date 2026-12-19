import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { HOTEL_MEDIA } from '../../data/seedData';
import { MediaFrame } from '../common/MediaFrame';
import { SectionHeading } from '../common/SectionHeading';

export const AboutPage: React.FC = () => {
  const { hotelProfile, navigate, openBookingModal } = useHotel();

  const pillars = [
    {
      index: '01.',
      title: 'Calm & Restful Spaces',
      body: 'Clean, composed interiors free from unnecessary noise or clutter—supporting restorative rest for travelers arriving for work, family visits, or extended stays.',
    },
    {
      index: '02.',
      title: 'Direct, Honest Hospitality',
      body: 'Straightforward reservation communication, clear room information, and attentive reception support directly from our team without intermediaries.',
    },
    {
      index: '03.',
      title: 'Grounded in Lideta',
      body: 'Situated in Geja Sefer, Lideta, Haven Hotel keeps guests connected to Addis Ababa’s neighborhoods while offering a quiet residential retreat to return to.',
    },
  ];

  return (
    <div className="bg-[var(--surface-canvas)] text-[var(--text-primary)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-end pb-16 border-b border-[var(--border-hairline)]">
          <div className="lg:col-span-7">
            <SectionHeading
              kicker="About Haven Hotel"
              title="Hospitality shaped around calm, clarity, and personal care."
              description={hotelProfile.introBody}
            />
          </div>
          <div className="lg:col-span-5 text-xs text-[var(--text-muted)] leading-relaxed lg:text-right">
            <p className="font-medium text-[var(--text-primary)]">
              {hotelProfile.address}, {hotelProfile.city}
            </p>
            <p className="mt-1">
              Historical milestones, awards, and additional property facts are
              intentionally omitted until verified by hotel management.
            </p>
          </div>
        </div>

        <div className="py-12 lg:py-16">
          <MediaFrame
            src={HOTEL_MEDIA.heroArchitecture}
            alt="Haven Hotel architectural exterior facade at dusk"
            aspectClass="aspect-[16/9] lg:aspect-[21/9]"
            className="rounded-3xl shadow-xl border border-[var(--border-hairline)]"
          />
          <p className="mt-3 text-xs text-[var(--text-muted)] italic">
            Representative exterior photography prepared for Stage 1 review.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 py-12 lg:py-16 border-y border-[var(--border-hairline)]">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.14em] text-[var(--accent-gold-strong)] mb-3">
              Our Philosophy
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl leading-[1.15]">
              Uncomplicated comfort at every point of the stay.
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-5 text-[15px] text-[var(--text-secondary)] leading-[1.8]">
            <p>{hotelProfile.philosophyBody}</p>
            <p>
              From the first inquiry on WhatsApp or phone to check-out morning,
              our aim is that every guest knows what to expect: clean rooms,
              clear pricing, respectful privacy, and helpful assistance whenever
              needed.
            </p>
          </div>
        </div>

        <div className="py-16 lg:py-20 grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12 border-b border-[var(--border-hairline)]">
          {pillars.map((pillar) => (
            <div key={pillar.index} className="space-y-3">
              <p className="font-mono text-xs text-[var(--accent-gold-strong)]">
                {pillar.index}
              </p>
              <h3 className="font-serif text-2xl">{pillar.title}</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-[1.75]">
                {pillar.body}
              </p>
            </div>
          ))}
        </div>

        <div className="pt-16 lg:pt-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <MediaFrame
              src={HOTEL_MEDIA.roomSuite}
              alt="Representative executive suite living space at Haven Hotel"
              aspectClass="aspect-[4/3]"
              className="rounded-3xl shadow-xl border border-[var(--border-hairline)]"
            />
          </div>
          <div className="lg:col-span-6 space-y-6">
            <SectionHeading
              kicker="Plan Your Visit"
              title="Experience Haven Hotel in Geja Sefer, Lideta."
              description="Explore our six accommodation categories or reach out directly to our front desk."
            />
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => openBookingModal()}
                className="px-7 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] cursor-pointer"
              >
                Book Your Stay
              </button>
              <button
                type="button"
                onClick={() => navigate('location')}
                className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.06em] border-b border-[var(--border-strong)] pb-1 cursor-pointer"
              >
                View Location & Map
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
