import React, { useState } from 'react';
import { Compass, MapPin } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { SectionHeading } from '../common/SectionHeading';

export const VirtualTourPage: React.FC = () => {
  const { tourStops, openBookingModal } = useHotel();
  const [activeStopId, setActiveStopId] = useState(tourStops[0]?.id || '');

  const currentStop =
    tourStops.find((s) => s.id === activeStopId) || tourStops[0];

  if (!currentStop) return null;

  return (
    <div className="bg-[var(--surface-canvas)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="pb-10 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <SectionHeading
            kicker="Interactive Walkthrough"
            title="Virtual Hotel Tour"
            description="Navigate through key spaces using the scene markers on the photograph or the floor selector below. Currently displays representative Stage 1 placeholder photography."
          />
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Compass className="w-4 h-4 text-[var(--accent-gold)]" strokeWidth={1.5} />
            <span>{currentStop.areaLabel}</span>
          </div>
        </div>

        {/* Interactive Hotspot Stage */}
        <div className="mt-10 relative overflow-hidden rounded-3xl shadow-2xl border border-[var(--border-hairline)] bg-[#161311] aspect-[16/9] max-h-[620px] w-full">
          <img
            key={currentStop.id}
            src={currentStop.imageUrl}
            alt={currentStop.title}
            referrerPolicy="no-referrer"
            style={{ objectPosition: currentStop.imagePosition || 'center' }}
            className="w-full h-full object-cover animate-haven-enter"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#161311]/80 via-transparent to-[#161311]/20"
            aria-hidden="true"
          />

          {/* Interactive Hotspots */}
          {currentStop.hotspots.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => setActiveStopId(spot.targetStopId)}
              style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#161311]/85 backdrop-blur-sm text-[#FCFBF8] border border-[#DFBF86]/65 text-xs font-medium hover:bg-[#FCFBF8] hover:text-[#1D1916] transition-colors cursor-pointer whitespace-nowrap shadow-lg"
            >
              <MapPin className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>{spot.label}</span>
            </button>
          ))}

          {/* Scene Caption Bar */}
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-[#FCFBF8]">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DFBF86]">
                {currentStop.areaLabel}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal mt-1">
                {currentStop.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#E5DDD1] mt-2 leading-relaxed">
                {currentStop.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openBookingModal()}
              className="self-start sm:self-auto px-6 py-2.5 rounded-full bg-[#FCFBF8] text-[#1D1916] text-xs font-semibold tracking-[0.04em] hover:bg-[#EFEBE3] transition-colors cursor-pointer whitespace-nowrap shadow-lg"
            >
              Book Your Stay
            </button>
          </div>
        </div>

        {/* Scene Strip */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-3">
          {tourStops.map((stop) => {
            const active = stop.id === currentStop.id;
            return (
              <button
                key={stop.id}
                type="button"
                onClick={() => setActiveStopId(stop.id)}
                className={`text-left rounded-2xl border-2 transition-all cursor-pointer overflow-hidden ${
                  active
                    ? 'border-[var(--accent-gold)] bg-[var(--surface-ivory)] shadow-md'
                    : 'border-[var(--border-hairline)] opacity-75 hover:opacity-100'
                }`}
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#EFEBE3]">
                  <img
                    src={stop.imageUrl}
                    alt={stop.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="px-2.5 py-2 text-[11px] font-medium text-[var(--text-primary)] truncate">
                  {stop.title}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
