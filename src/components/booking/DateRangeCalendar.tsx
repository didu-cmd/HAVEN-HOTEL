import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Reservation, RoomCategory } from '../../types/hotel';
import {
  calculateNights,
  getAvailableRoomCount,
  getTodayIso,
} from '../../utils/booking';

interface DateRangeCalendarProps {
  checkIn: string;
  checkOut: string;
  onChange: (nextCheckIn: string, nextCheckOut: string) => void;
  room?: RoomCategory;
  reservations?: Reservation[];
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toIso(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const DateRangeCalendar: React.FC<DateRangeCalendarProps> = ({
  checkIn,
  checkOut,
  onChange,
  room,
  reservations = [],
}) => {
  const today = getTodayIso();
  const initialDate = checkIn ? new Date(`${checkIn}T00:00:00`) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [hoverIso, setHoverIso] = useState<string | null>(null);
  const [pickingEnd, setPickingEnd] = useState(false);

  const monthLabel = useMemo(() => {
    const d = new Date(viewYear, viewMonth, 1);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = Array(firstDay).fill(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(day);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (iso: string) => {
    if (iso < today) return;
    if (!pickingEnd || !checkIn || iso <= checkIn) {
      const nextOut = checkOut && checkOut > iso ? checkOut : '';
      onChange(iso, nextOut);
      setPickingEnd(true);
    } else {
      onChange(checkIn, iso);
      setPickingEnd(false);
    }
  };

  const activeEnd = pickingEnd && hoverIso && hoverIso > checkIn ? hoverIso : checkOut;
  const nights = calculateNights(checkIn, checkOut);

  return (
    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-4">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={handlePrevMonth}
          aria-label="Previous month"
          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <p className="font-serif text-lg font-medium text-[var(--text-primary)]">
          {monthLabel}
        </p>
        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Next month"
          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
        >
          <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-center text-[10px] font-medium tracking-[0.06em] text-[var(--text-muted)] py-1"
          >
            {day}
          </div>
        ))}
      </div>

      <div
        className="grid grid-cols-7 gap-1"
        onMouseLeave={() => setHoverIso(null)}
      >
        {calendarCells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} />;
          }
          const iso = toIso(viewYear, viewMonth, day);
          const isPast = iso < today;
          const isStart = iso === checkIn;
          const isEnd = iso === checkOut;
          const isInRange =
            Boolean(checkIn && activeEnd && iso > checkIn && iso < activeEnd);

          const availCount =
            room && !isPast
              ? getAvailableRoomCount(
                  room,
                  iso,
                  toIso(viewYear, viewMonth, day + 1),
                  reservations,
                )
              : null;
          const soldOut = availCount === 0;

          return (
            <button
              key={iso}
              type="button"
              disabled={isPast}
              onClick={() => handleSelectDay(iso)}
              onMouseEnter={() => setHoverIso(iso)}
              title={
                isPast
                  ? 'Past date'
                  : soldOut
                    ? 'Fully booked in sample preview'
                    : availCount !== null
                      ? `${availCount} room(s) available`
                      : iso
              }
              className={`h-9 rounded-lg text-xs tabular-nums transition-colors cursor-pointer relative ${
                isPast
                  ? 'text-[var(--border-strong)] cursor-not-allowed line-through'
                  : isStart || isEnd
                    ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] font-medium'
                    : isInRange
                      ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                      : soldOut
                        ? 'text-[#8B3A3A]/70 line-through hover:bg-[var(--surface-subtle)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span>
          {pickingEnd
            ? 'Select check-out date'
            : nights > 0
              ? `${nights} night${nights > 1 ? 's' : ''} selected`
              : 'Click a check-in date'}
        </span>
        {room && (
          <span className="tabular-nums">
            Inventory check active · {room.totalInventory} total
          </span>
        )}
      </div>
    </div>
  );
};
