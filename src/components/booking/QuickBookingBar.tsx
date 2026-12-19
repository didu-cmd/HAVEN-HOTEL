import React, { useState } from 'react';
import { ArrowRight, BedDouble, Calendar, Users } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import {
  addDaysIso,
  calculateNights,
  getTodayIso,
  validateBookingDates,
} from '../../utils/booking';

export const QuickBookingBar: React.FC = () => {
  const {
    rooms,
    bookingDraft,
    updateBookingDraft,
    openBookingModal,
    formatPrice,
    t,
  } = useHotel();
  const [error, setError] = useState<string | null>(null);

  const today = getTodayIso();
  const nights = calculateNights(bookingDraft.checkIn, bookingDraft.checkOut);

  const handleCheckInChange = (value: string) => {
    setError(null);
    const nextCheckOut =
      bookingDraft.checkOut <= value
        ? addDaysIso(value, 1)
        : bookingDraft.checkOut;
    updateBookingDraft({ checkIn: value, checkOut: nextCheckOut });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const dateError = validateBookingDates(
      bookingDraft.checkIn,
      bookingDraft.checkOut,
    );
    if (dateError) {
      setError(dateError);
      return;
    }
    setError(null);
    openBookingModal();
  };

  return (
    <form
      onSubmit={handleSearch}
      className="rounded-2xl bg-[var(--surface-ivory)]/96 backdrop-blur-md border border-[var(--border-hairline)] shadow-[0_24px_60px_rgba(22,19,17,0.28)] p-2 sm:p-2.5"
      aria-label="Quick booking search"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-1.5 items-stretch">
        <label className="lg:col-span-2 flex flex-col justify-center px-4 py-3 rounded-xl cursor-pointer hover:bg-[var(--surface-subtle)] transition-colors">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-strong)] mb-1">
            <Calendar className="w-3 h-3" strokeWidth={1.7} />
            {t.booking.checkIn}
          </span>
          <input
            type="date"
            min={today}
            value={bookingDraft.checkIn}
            onChange={(e) => handleCheckInChange(e.target.value)}
            className="bg-transparent text-[13px] font-medium text-[var(--text-primary)] focus:outline-none tabular-nums cursor-pointer"
          />
        </label>

        <label className="lg:col-span-2 flex flex-col justify-center px-4 py-3 rounded-xl cursor-pointer hover:bg-[var(--surface-subtle)] transition-colors">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-strong)] mb-1">
            <Calendar className="w-3 h-3" strokeWidth={1.7} />
            {t.booking.checkOut}
          </span>
          <input
            type="date"
            min={addDaysIso(bookingDraft.checkIn || today, 1)}
            value={bookingDraft.checkOut}
            onChange={(e) => {
              setError(null);
              updateBookingDraft({ checkOut: e.target.value });
            }}
            className="bg-transparent text-[13px] font-medium text-[var(--text-primary)] focus:outline-none tabular-nums cursor-pointer"
          />
        </label>

        <label className="lg:col-span-3 flex flex-col justify-center px-4 py-3 rounded-xl cursor-pointer hover:bg-[var(--surface-subtle)] transition-colors">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-strong)] mb-1">
            <BedDouble className="w-3 h-3" strokeWidth={1.7} />
            {t.booking.roomCategory}
          </span>
          <select
            aria-label={t.booking.roomCategory}
            value={bookingDraft.roomId}
            onChange={(e) => updateBookingDraft({ roomId: e.target.value })}
            className="bg-transparent text-[13px] font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer truncate pr-2"
          >
            {rooms.map((room) => (
              <option key={room.id} value={room.id} className="text-[#1D1916]">
                {room.name} ({formatPrice(room.nightlyRateUsd)})
              </option>
            ))}
          </select>
        </label>

        <div className="lg:col-span-2 flex flex-col justify-center px-4 py-3 rounded-xl hover:bg-[var(--surface-subtle)] transition-colors">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-strong)] mb-1">
            <Users className="w-3 h-3" strokeWidth={1.7} />
            {t.booking.guests}
          </span>
          <div className="flex items-center gap-2 text-[13px] text-[var(--text-primary)]">
            <select
              aria-label={t.booking.adults}
              value={bookingDraft.adults}
              onChange={(e) =>
                updateBookingDraft({ adults: Number(e.target.value) })
              }
              className="bg-transparent font-medium focus:outline-none cursor-pointer tabular-nums"
            >
              {[1, 2, 3, 4].map((count) => (
                <option key={count} value={count} className="text-[#1D1916]">
                  {count} {count === 1 ? 'Adult' : 'Adults'}
                </option>
              ))}
            </select>
            <span className="opacity-30" aria-hidden="true">
              ·
            </span>
            <select
              aria-label={t.booking.children}
              value={bookingDraft.children}
              onChange={(e) =>
                updateBookingDraft({ children: Number(e.target.value) })
              }
              className="bg-transparent font-medium focus:outline-none cursor-pointer tabular-nums"
            >
              {[0, 1, 2, 3].map((count) => (
                <option key={count} value={count} className="text-[#1D1916]">
                  {count} Ch.
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sm:col-span-2 lg:col-span-3 flex items-stretch">
          <button
            type="submit"
            className="w-full min-h-[54px] px-5 py-3.5 rounded-xl bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-[13px] font-semibold tracking-[0.03em] hover:bg-[var(--btn-primary-hover)] transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-md"
          >
            <span>
              {t.booking.checkAvailability}
              {nights > 0 ? ` · ${nights}n` : ''}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.7} />
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-2 px-4 py-2 rounded-xl bg-[#F9F0F0] dark:bg-[#2A1919] border border-[#E6CECE] dark:border-[#5C3030] text-xs text-[#8B3A3A] dark:text-[#E59898]"
        >
          {error}
        </div>
      )}
    </form>
  );
};
