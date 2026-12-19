import React from 'react';
import { ArrowUpRight, MapPin, Phone } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import {
  buildWhatsAppBookingUrl,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsEmbedUrl,
} from '../../utils/contact';
import { SectionHeading } from '../common/SectionHeading';

export const LocationPage: React.FC = () => {
  const { hotelProfile, openBookingModal } = useHotel();

  const mapsEmbedUrl = getGoogleMapsEmbedUrl(hotelProfile);
  const directionsUrl = getGoogleMapsDirectionsUrl(hotelProfile);
  const whatsappUrl = buildWhatsAppBookingUrl(hotelProfile.whatsappNumber);

  return (
    <div className="bg-[var(--surface-canvas)] text-[var(--text-primary)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="pb-12 border-b border-[var(--border-hairline)]">
          <SectionHeading
            kicker="Location & Arrival"
            title="Find Haven Hotel in Addis Ababa."
            description="Located in Geja Sefer, Lideta, Addis Ababa, Ethiopia. Use the interactive map below to preview directions or contact our front desk for arrival guidance."
          />
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-8 min-h-[420px] lg:min-h-[520px] rounded-3xl shadow-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] overflow-hidden">
            <iframe
              title="Interactive Google Map of Haven Hotel in Geja Sefer, Lideta, Addis Ababa, Ethiopia"
              src={mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full min-h-[420px] border-0"
            />
          </div>

          <div className="lg:col-span-4 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-sm p-8 flex flex-col justify-between">
            <div className="space-y-8">
              <div>
                <h2 className="font-serif text-2xl mb-4">Hotel Address</h2>
                <div className="flex items-start gap-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                  <MapPin
                    className="w-4 h-4 text-[var(--accent-gold)] shrink-0 mt-1"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      {hotelProfile.name}
                    </p>
                    <p>{hotelProfile.address}</p>
                    <p>{hotelProfile.district}</p>
                    <p>
                      {hotelProfile.city}, {hotelProfile.country}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[var(--border-hairline)]">
                <h3 className="font-serif text-xl mb-3">Arrival Assistance</h3>
                <a
                  href={`tel:${hotelProfile.phoneRaw}`}
                  className="inline-flex items-center gap-2.5 text-sm font-medium hover:text-[var(--accent-gold-strong)] tabular-nums"
                >
                  <Phone className="w-4 h-4 text-[var(--accent-gold)]" strokeWidth={1.5} />
                  {hotelProfile.phoneDisplay}
                </a>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed mt-3">
                  Check-in: {hotelProfile.checkInTime}
                  <br />
                  Check-out: {hotelProfile.checkOutTime}
                </p>
              </div>

              <div className="pt-6 border-t border-[var(--border-hairline)]">
                <h3 className="font-serif text-xl mb-2">
                  Nearby Attractions & Landmarks
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Verified nearby landmarks, transit links, and driving-time
                  estimates will be published after confirmation with Haven
                  Hotel management so guests receive accurate travel times.
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[var(--border-hairline)] flex flex-col gap-3">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] inline-flex items-center justify-center gap-2"
              >
                Open Directions in Google Maps
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>
              <div className="grid grid-cols-2 gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-full border border-[var(--border-strong)] text-xs font-medium text-center"
                >
                  WhatsApp Pin
                </a>
                <button
                  type="button"
                  onClick={() => openBookingModal()}
                  className="py-2.5 px-3 rounded-full border border-[var(--border-strong)] text-xs font-medium cursor-pointer"
                >
                  Book Stay
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
