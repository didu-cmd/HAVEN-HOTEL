import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Mail,
  Phone,
  Tag,
} from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import {
  fetchPublicRoomAvailability,
  PublicBookingConfirmation,
  submitPublicBooking,
} from '../../services/api';
import { Reservation } from '../../types/hotel';
import {
  calculateNights,
  formatDateDisplay,
  getAvailableRoomCount,
  validateBookingDates,
} from '../../utils/booking';
import { buildWhatsAppBookingUrl } from '../../utils/contact';
import { MediaFrame } from '../common/MediaFrame';
import { Modal } from '../common/Modal';
import { DateRangeCalendar } from './DateRangeCalendar';

export const BookingModal: React.FC = () => {
  const {
    bookingModalOpen,
    closeBookingModal,
    bookingDraft,
    updateBookingDraft,
    rooms,
    reservations,
    promoCodes,
    createReservation,
    hotelProfile,
    navigate,
    formatPrice,
    guestUser,
  } = useHotel();

  const [step, setStep] = useState<'details' | 'review' | 'recorded'>('details');
  const [showCalendar, setShowCalendar] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [sendReminders, setSendReminders] = useState(true);
  const [paymentMethod, setPaymentMethod] =
    useState<Reservation['paymentMethodPreview']>('pay_at_hotel');
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [serverAvailability, setServerAvailability] = useState<Record<string, number> | null>(null);
  const [recordedReservation, setRecordedReservation] =
    useState<PublicBookingConfirmation | null>(null);

  useEffect(() => {
    if (bookingModalOpen) {
      setStep('details');
      setFormError(null);
      setSubmitting(false);
      setRecordedReservation(null);
      setPromoInput(bookingDraft.promoCode || '');
      setPromoFeedback(null);
      if (guestUser) {
        setGuestName((prev) => prev || guestUser.fullName);
        setGuestEmail((prev) => prev || guestUser.email);
        setGuestPhone((prev) => prev || guestUser.phone);
      }
    }
  }, [bookingModalOpen, bookingDraft.promoCode, guestUser]);

  // Fetch live server-side room availability whenever dates or modal open state change
  useEffect(() => {
    if (!bookingModalOpen || !bookingDraft.checkIn || !bookingDraft.checkOut) return;
    let active = true;
    fetchPublicRoomAvailability(bookingDraft.checkIn, bookingDraft.checkOut)
      .then((res) => {
        if (!active) return;
        const map: Record<string, number> = {};
        for (const r of res.rooms) {
          map[r.id] = r.availableUnits;
        }
        setServerAvailability(map);
      })
      .catch(() => {
        if (active) setServerAvailability(null);
      });
    return () => {
      active = false;
    };
  }, [bookingModalOpen, bookingDraft.checkIn, bookingDraft.checkOut]);

  const selectedRoom =
    rooms.find((r) => r.id === bookingDraft.roomId) || rooms[0];

  const nights = calculateNights(bookingDraft.checkIn, bookingDraft.checkOut);
  const dateError = validateBookingDates(
    bookingDraft.checkIn,
    bookingDraft.checkOut,
  );

  const availableRooms = useMemo(() => {
    if (!selectedRoom) return 0;
    if (serverAvailability && selectedRoom.id in serverAvailability) {
      return serverAvailability[selectedRoom.id];
    }
    return getAvailableRoomCount(
      selectedRoom,
      bookingDraft.checkIn,
      bookingDraft.checkOut,
      reservations,
    );
  }, [selectedRoom, bookingDraft.checkIn, bookingDraft.checkOut, reservations, serverAvailability]);

  const maxRoomCount = Math.max(1, availableRooms);
  const clampedRoomCount = Math.min(bookingDraft.roomCount, maxRoomCount);

  const subtotalUsd =
    selectedRoom && nights > 0
      ? selectedRoom.nightlyRateUsd * nights * clampedRoomCount
      : 0;

  const appliedPromo = useMemo(() => {
    const code = bookingDraft.promoCode.trim().toUpperCase();
    if (!code) return null;
    const match = promoCodes.find((p) => p.code.toUpperCase() === code && p.active);
    if (!match) return null;
    if (nights < match.minNights) return null;
    return match;
  }, [bookingDraft.promoCode, promoCodes, nights]);

  const discountUsd = appliedPromo
    ? Math.round((subtotalUsd * appliedPromo.discountPercent) / 100)
    : 0;
  const totalAmountUsd = Math.max(0, subtotalUsd - discountUsd);

  const occupancyLimit = selectedRoom
    ? selectedRoom.maxOccupancy * clampedRoomCount
    : 0;
  const totalGuests = bookingDraft.adults + bookingDraft.children;
  const exceedsOccupancy = totalGuests > occupancyLimit;

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      updateBookingDraft({ promoCode: '' });
      setPromoFeedback(null);
      return;
    }
    const found = promoCodes.find((p) => p.code.toUpperCase() === code);
    if (!found || !found.active) {
      setPromoFeedback('Code not active or unrecognized.');
      updateBookingDraft({ promoCode: '' });
      return;
    }
    if (nights < found.minNights) {
      setPromoFeedback(`Requires a minimum stay of ${found.minNights} nights.`);
      updateBookingDraft({ promoCode: '' });
      return;
    }
    updateBookingDraft({ promoCode: found.code });
    setPromoFeedback(`Applied ${found.discountPercent}% sample discount (${found.code}).`);
  };

  const handleReviewStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (dateError) {
      setFormError(dateError);
      return;
    }
    if (!selectedRoom || availableRooms < 1) {
      setFormError('No rooms of this category remain available for those dates.');
      return;
    }
    if (exceedsOccupancy) {
      setFormError(
        `Capacity is up to ${occupancyLimit} guest(s). Add another room or pick a larger suite.`,
      );
      return;
    }
    if (!guestName.trim()) {
      setFormError('Please enter the primary guest full name.');
      return;
    }
    if (!guestEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!guestPhone.trim() || guestPhone.trim().length < 7) {
      setFormError('Please enter a contact telephone number.');
      return;
    }
    setFormError(null);
    setStep('review');
  };

  const handleSubmitServerBooking = async () => {
    if (!selectedRoom || submitting) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const response = await submitPublicBooking({
        roomId: selectedRoom.id,
        checkIn: bookingDraft.checkIn,
        checkOut: bookingDraft.checkOut,
        adults: bookingDraft.adults,
        children: bookingDraft.children,
        roomCount: clampedRoomCount,
        promoCode: appliedPromo?.code || undefined,
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim(),
        specialRequests: specialRequests.trim(),
        sendReminders,
        paymentMethod,
      });

      const booking = response.booking;
      // Mirror minimal confirmation record in local guest view history (NOT primary database)
      createReservation({
        referenceCode: booking.referenceCode,
        roomId: selectedRoom.id,
        roomName: booking.roomName,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        nights: booking.nights,
        adults: booking.adults,
        children: booking.children,
        roomCount: booking.roomCount,
        nightlyRateUsd: selectedRoom.nightlyRateUsd,
        subtotalUsd: booking.subtotalUsd,
        discountUsd: booking.discountUsd,
        promoCode: booking.promoCode,
        totalAmountUsd: booking.totalAmountUsd,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        guestPhone: booking.guestPhone,
        specialRequests: specialRequests.trim(),
        sendReminders,
        paymentMethodPreview: paymentMethod,
        source: 'direct_web_preview',
      });

      setRecordedReservation(booking);
      setStep('recorded');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit booking request.';
      setFormError(msg);
      setStep('details');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappConfirmUrl = buildWhatsAppBookingUrl(
    hotelProfile.whatsappNumber,
    recordedReservation
      ? {
          referenceCode: recordedReservation.referenceCode,
          roomName: recordedReservation.roomName,
          roomCount: recordedReservation.roomCount,
          checkIn: recordedReservation.checkIn,
          checkOut: recordedReservation.checkOut,
          adults: recordedReservation.adults,
          children: recordedReservation.children,
          guestName: recordedReservation.guestName,
        }
      : {
          roomName: selectedRoom?.name,
          roomCount: clampedRoomCount,
          checkIn: bookingDraft.checkIn,
          checkOut: bookingDraft.checkOut,
          adults: bookingDraft.adults,
          children: bookingDraft.children,
          guestName: guestName || undefined,
        },
  );

  return (
    <Modal
      open={bookingModalOpen}
      onClose={closeBookingModal}
      title={
        step === 'recorded'
          ? 'Reservation Request Submitted'
          : step === 'review'
            ? 'Review Your Reservation'
            : 'Reserve Your Stay'
      }
      subtitle={
        step === 'recorded'
          ? 'Sent directly to Haven Hotel Reception for availability verification and approval.'
          : 'Live server availability check · No payment charged until confirmed.'
      }
      maxWidthClass="max-w-4xl"
    >
      {step === 'details' && (
        <form
          onSubmit={handleReviewStep}
          className="grid grid-cols-1 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
            {/* Dates + Calendar Toggle */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)]">
                  Stay Dates ({nights} night{nights === 1 ? '' : 's'})
                </span>
                <button
                  type="button"
                  onClick={() => setShowCalendar((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-gold-strong)] cursor-pointer hover:underline"
                >
                  <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {showCalendar ? 'Hide Calendar' : 'Open Date Calendar'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="px-4 py-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)]">
                  <span className="block text-[10px] text-[var(--text-muted)]">
                    Check-in
                  </span>
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {formatDateDisplay(bookingDraft.checkIn)}
                  </span>
                </div>
                <div className="px-4 py-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)]">
                  <span className="block text-[10px] text-[var(--text-muted)]">
                    Check-out
                  </span>
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {formatDateDisplay(bookingDraft.checkOut)}
                  </span>
                </div>
              </div>

              {showCalendar && (
                <DateRangeCalendar
                  checkIn={bookingDraft.checkIn}
                  checkOut={bookingDraft.checkOut}
                  room={selectedRoom}
                  reservations={reservations}
                  onChange={(nextIn, nextOut) => {
                    updateBookingDraft({
                      checkIn: nextIn,
                      checkOut: nextOut || bookingDraft.checkOut,
                    });
                    setFormError(null);
                  }}
                />
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)] mb-1.5">
                  Room Category
                </label>
                <select
                  value={selectedRoom?.id || ''}
                  onChange={(e) => {
                    updateBookingDraft({ roomId: e.target.value, roomCount: 1 });
                    setFormError(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
                >
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name} — {formatPrice(room.nightlyRateUsd)}/night
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)] mb-1.5">
                  Rooms
                </label>
                <select
                  value={clampedRoomCount}
                  onChange={(e) =>
                    updateBookingDraft({ roomCount: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] tabular-nums"
                >
                  {Array.from(
                    { length: Math.max(1, availableRooms) },
                    (_, i) => i + 1,
                  ).map((n) => (
                    <option key={n} value={n}>
                      {n} Room{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)] mb-1.5">
                  Adults
                </label>
                <select
                  value={bookingDraft.adults}
                  onChange={(e) =>
                    updateBookingDraft({ adults: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] tabular-nums"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} Adult{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)] mb-1.5">
                  Children
                </label>
                <select
                  value={bookingDraft.children}
                  onChange={(e) =>
                    updateBookingDraft({ children: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] tabular-nums"
                >
                  {[0, 1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n} Child{n === 1 ? '' : 'ren'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Promo code input */}
            <div>
              <label className="block text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)] mb-1.5">
                Promotional Code (Optional)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag
                    className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="DIRECT15 · LONGSTAY20"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] font-mono text-xs text-[var(--text-primary)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="px-5 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {promoFeedback && (
                <p
                  className={`text-[11px] mt-1.5 ${
                    appliedPromo ? 'text-[#2F5D46]' : 'text-[#8B3A3A]'
                  }`}
                >
                  {promoFeedback}
                </p>
              )}
            </div>

            {/* Guest details */}
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-4">
              <h4 className="font-serif text-xl text-[var(--text-primary)]">
                Guest Details
              </h4>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Primary guest full name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
                />
                <input
                  type="tel"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+251 9X XXX XXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Special requests (arrival time, bedding, parking inquiry...)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] resize-none"
              />

              {/* Payment method preview */}
              <div className="space-y-2">
                <p className="text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)]">
                  Payment Preference (Preview — no live charge)
                </p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    { id: 'pay_at_hotel', label: 'Pay at Hotel' },
                    { id: 'telebirr_preview', label: 'Telebirr (Stage 2)' },
                    { id: 'card_preview', label: 'Card (Stage 2)' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setPaymentMethod(opt.id as Reservation['paymentMethodPreview'])
                      }
                      className={`py-2.5 px-2 rounded-xl border text-center cursor-pointer transition-colors ${
                        paymentMethod === opt.id
                          ? 'border-[var(--accent-gold)] bg-[var(--surface-subtle)] text-[var(--text-primary)] font-medium'
                          : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendReminders}
                  onChange={(e) => setSendReminders(e.target.checked)}
                />
                Request automated pre-arrival email reminders (Stage 2 ready)
              </label>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 px-4 py-3 rounded-xl bg-[#F9F0F0] dark:bg-[#2A1919] border border-[#E6CECE] dark:border-[#5C3030] text-xs text-[#8B3A3A] dark:text-[#E59898]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>{formError}</span>
              </div>
            )}

            <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
              <a
                href={whatsappConfirmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[var(--text-muted)] underline underline-offset-4 hover:text-[var(--text-primary)]"
              >
                WhatsApp instead
              </a>
              <button
                type="submit"
                className="px-7 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] cursor-pointer"
              >
                Review Summary
              </button>
            </div>
          </div>

          {/* Right Summary */}
          <aside className="lg:col-span-5 bg-[var(--surface-subtle)] border-t lg:border-t-0 lg:border-l border-[var(--border-hairline)] p-6 sm:p-8 flex flex-col justify-between lg:rounded-br-3xl rounded-b-3xl lg:rounded-bl-none">
            <div>
              {selectedRoom && (
                <>
                  <MediaFrame
                    src={selectedRoom.imageUrl}
                    alt={selectedRoom.imageAlt}
                    objectPosition={selectedRoom.imagePosition}
                    aspectClass="aspect-[16/10]"
                    className="mb-5 rounded-2xl"
                  />
                  <p className="text-[11px] font-medium tracking-[0.12em] text-[var(--accent-gold-strong)]">
                    {selectedRoom.categoryLabel}
                  </p>
                  <h4 className="font-serif text-2xl text-[var(--text-primary)] mt-1">
                    {selectedRoom.name}
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {selectedRoom.bedConfiguration} · Up to {selectedRoom.maxOccupancy} guests
                  </p>
                </>
              )}

              <dl className="mt-6 pt-5 border-t border-[var(--border-hairline)] space-y-2.5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">Available</dt>
                  <dd
                    className={`font-medium tabular-nums ${
                      availableRooms > 0 ? 'text-[#2F5D46]' : 'text-[#8B3A3A]'
                    }`}
                  >
                    {availableRooms > 0 ? `${availableRooms} rooms` : 'Unavailable'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">
                    Subtotal ({nights}n × {clampedRoomCount}r)
                  </dt>
                  <dd className="tabular-nums text-[var(--text-primary)]">
                    {formatPrice(subtotalUsd)}
                  </dd>
                </div>
                {appliedPromo && discountUsd > 0 && (
                  <div className="flex justify-between gap-4 text-[#2F5D46]">
                    <dt>
                      Promo ({appliedPromo.code} · -{appliedPromo.discountPercent}%)
                    </dt>
                    <dd className="tabular-nums">-{formatPrice(discountUsd)}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="mt-8 pt-5 border-t border-[var(--border-strong)]">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[var(--text-muted)]">
                  Estimated Total
                </span>
                <span className="font-serif text-3xl text-[var(--text-primary)] tabular-nums">
                  {formatPrice(totalAmountUsd)}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-2 leading-relaxed">
                Final total and room availability are verified by the Haven Hotel
                server. Reservations begin in PENDING status until confirmed by reception.
              </p>
            </div>
          </aside>
        </form>
      )}

      {step === 'review' && selectedRoom && (
        <div className="p-6 sm:p-8 space-y-6">
          <div className="rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-4 text-xs text-[var(--text-secondary)]">
            Review details before submitting your reservation request to Haven
            Hotel Reception. No payment card is charged online.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm border-b border-[var(--border-hairline)] pb-6">
            <dl className="space-y-2.5">
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Room</dt>
                <dd className="font-medium">{selectedRoom.name} × {clampedRoomCount}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Dates</dt>
                <dd className="tabular-nums">
                  {formatDateDisplay(bookingDraft.checkIn)} — {formatDateDisplay(bookingDraft.checkOut)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Guests</dt>
                <dd className="tabular-nums">
                  {bookingDraft.adults} Adults, {bookingDraft.children} Children
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Reminders</dt>
                <dd>{sendReminders ? 'Requested (Stage 2)' : 'Off'}</dd>
              </div>
            </dl>
            <dl className="space-y-2.5">
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Guest</dt>
                <dd className="font-medium">{guestName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Email</dt>
                <dd>{guestEmail}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Phone</dt>
                <dd className="tabular-nums">{guestPhone}</dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-[var(--border-hairline)]">
                <dt className="font-medium">Estimated Total</dt>
                <dd className="font-serif text-2xl tabular-nums">
                  {formatPrice(totalAmountUsd)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex justify-between gap-4">
            <button
              type="button"
              onClick={() => setStep('details')}
              className="px-5 py-2.5 rounded-full border border-[var(--border-strong)] text-xs font-medium cursor-pointer"
            >
              Edit Details
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitServerBooking}
              className="px-7 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Submitting Request...' : 'Submit Booking Request'}
            </button>
          </div>
        </div>
      )}

      {step === 'recorded' && recordedReservation && (
        <div className="p-6 sm:p-10 text-center max-w-2xl mx-auto">
          <CheckCircle2
            className="w-10 h-10 text-[#2F5D46] mx-auto mb-4"
            strokeWidth={1.3}
          />
          <p className="text-xs font-medium tracking-[0.14em] text-[var(--accent-gold-strong)]">
            Status: PENDING · Awaiting Reception Approval
          </p>
          <h4 className="font-serif text-3xl text-[var(--text-primary)] mt-2">
            Thank you, {recordedReservation.guestName}
          </h4>
          <p className="text-sm text-[var(--text-muted)] mt-3 leading-relaxed">
            Reference <span className="font-mono text-[var(--text-primary)]">{recordedReservation.referenceCode}</span>{' '}
            has been delivered directly to Haven Hotel Reception. Our team will
            verify availability and confirm your stay shortly.
          </p>

          {/* Summary card */}
          <div className="my-6 p-5 rounded-2xl text-left bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs space-y-1.5">
            <p className="flex items-center gap-2 font-medium text-[var(--text-primary)] pb-2 border-b border-[var(--border-hairline)]">
              <Mail className="w-3.5 h-3.5 text-[var(--accent-gold)]" strokeWidth={1.5} />
              Reservation Summary Recorded
            </p>
            <p className="text-[var(--text-muted)]">
              To: {recordedReservation.guestEmail}
            </p>
            <p className="text-[var(--text-muted)]">
              Room: {recordedReservation.roomName} × {recordedReservation.roomCount} ·{' '}
              {formatDateDisplay(recordedReservation.checkIn)} — {formatDateDisplay(recordedReservation.checkOut)}
            </p>
            <p className="text-[var(--text-primary)] font-medium tabular-nums">
              Estimated Total: {formatPrice(recordedReservation.totalAmountUsd)}
              {recordedReservation.promoCode ? ` (Promo ${recordedReservation.promoCode})` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={whatsappConfirmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold inline-flex items-center gap-2"
            >
              Send via WhatsApp
              <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
            </a>
            <a
              href={`tel:${hotelProfile.phoneRaw}`}
              className="px-5 py-3 rounded-full border border-[var(--border-strong)] text-xs font-medium inline-flex items-center gap-2 tabular-nums"
            >
              <Phone className="w-4 h-4" strokeWidth={1.5} />
              {hotelProfile.phoneDisplay}
            </a>
          </div>

          <div className="mt-6 pt-5 border-t border-[var(--border-hairline)] flex items-center justify-center gap-6 text-xs text-[var(--text-muted)]">
            <button
              type="button"
              onClick={() => {
                closeBookingModal();
                navigate('guest');
              }}
              className="underline underline-offset-4 cursor-pointer"
            >
              Track Booking in Guest Portal
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
