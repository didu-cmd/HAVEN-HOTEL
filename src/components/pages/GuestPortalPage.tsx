import React, { useMemo, useState } from 'react';
import { LogOut, Search, Star } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import {
  lookupPublicBooking,
  PublicLookupBooking,
  submitPublicBookingRequest,
} from '../../services/api';
import { formatDateDisplay, getReservationStatusLabel } from '../../utils/booking';
import { SectionHeading } from '../common/SectionHeading';

export const GuestPortalPage: React.FC = () => {
  const {
    guestUser,
    loginGuest,
    logoutGuest,
    updateGuestProfile,
    reservations,
    requestReservationCancellation,
    requestReservationModification,
    addReview,
    rooms,
    formatPrice,
    openBookingModal,
  } = useHotel();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Modification request input
  const [modTargetId, setModTargetId] = useState<string | null>(null);
  const [modNote, setModNote] = useState('');

  // Guest review submission
  const [reviewRoom, setReviewRoom] = useState(rooms[0]?.name || 'Deluxe Double Room');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewQuote, setReviewQuote] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  // Live server reservation lookup
  const [lookupRef, setLookupRef] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupResult, setLookupResult] = useState<PublicLookupBooking | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupNote, setLookupNote] = useState('');
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);

  const handleLookupBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupMessage(null);
    setLookupBusy(true);
    try {
      const res = await lookupPublicBooking(lookupRef, lookupEmail);
      setLookupResult(res.booking);
    } catch (err) {
      setLookupResult(null);
      setLookupError(err instanceof Error ? err.message : 'Unable to find reservation.');
    } finally {
      setLookupBusy(false);
    }
  };

  const handleLiveRequest = async (type: 'cancel' | 'modify') => {
    if (!lookupResult) return;
    setLookupMessage(null);
    setLookupError(null);
    try {
      const res = await submitPublicBookingRequest({
        referenceCode: lookupResult.referenceCode,
        email: lookupEmail,
        type,
        note: lookupNote.trim(),
      });
      setLookupMessage(res.message);
      setLookupNote('');
      const refreshed = await lookupPublicBooking(lookupResult.referenceCode, lookupEmail);
      setLookupResult(refreshed.booking);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Unable to send request.');
    }
  };

  const myBookings = useMemo(() => {
    if (!guestUser) return [];
    const exact = reservations.filter(
      (r) => r.guestEmail.toLowerCase() === guestUser.email.toLowerCase(),
    );
    return exact.length > 0 ? exact : reservations.slice(0, 2);
  }, [guestUser, reservations]);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (authMode === 'register' && !fullName.trim()) {
      setAuthError('Please enter your full name to create your preview profile.');
      return;
    }
    setAuthError(null);
    loginGuest(email, fullName, phone);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestUser || !reviewQuote.trim()) return;
    addReview({
      guestName: guestUser.fullName,
      guestOrigin: 'Guest Portal Submission',
      stayLabel: reviewRoom,
      rating: reviewRating,
      quote: reviewQuote.trim(),
      published: false,
      isPlaceholder: false,
    });
    setReviewQuote('');
    setReviewSubmitted(true);
    setTimeout(() => setReviewSubmitted(false), 3500);
  };

  if (!guestUser) {
    return (
      <div className="bg-[var(--surface-canvas)] pt-28 lg:pt-36 pb-24">
        <div className="max-w-lg mx-auto px-6">
          <SectionHeading
            kicker="Guest Portal · Stage 1 Preview"
            title={authMode === 'login' ? 'Sign in to your stay.' : 'Create a guest profile.'}
            description="Access booking history, request date modifications or cancellations, and share post-stay feedback. Authentication is simulated locally for Stage 1 review."
            align="center"
          />

          <div className="mt-10 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-lg p-8">
            <div className="grid grid-cols-2 rounded-full border border-[var(--border-strong)] p-1 mb-6 bg-[var(--surface-canvas)]">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`py-2 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                  authMode === 'login'
                    ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`py-2 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                  authMode === 'register'
                    ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
                />
              </div>

              {authMode === 'register' && (
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.1em] text-[var(--text-muted)] mb-1.5">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+251 9X XXX XXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] tabular-nums"
                  />
                </div>
              )}

              {authError && (
                <p className="text-xs text-[#8B3A3A]">{authError}</p>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] cursor-pointer"
              >
                {authMode === 'login' ? 'Enter Guest Portal' : 'Create Local Profile'}
              </button>
            </form>
          </div>

          {/* Live Server Reservation Lookup */}
          <div className="mt-8 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-lg p-8">
            <h2 className="font-serif text-2xl text-[var(--text-primary)]">
              Track Live Reservation Status
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Enter your booking reference and email to view real-time approval status from Haven Hotel Reception.
            </p>
            <form onSubmit={handleLookupBooking} className="mt-5 space-y-3">
              <input
                type="text"
                required
                value={lookupRef}
                onChange={(e) => setLookupRef(e.target.value.toUpperCase())}
                placeholder="Booking reference (e.g. HVN-2026-1234)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] font-mono text-sm text-[var(--text-primary)]"
              />
              <input
                type="email"
                required
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
                placeholder="Email address used when booking"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={lookupBusy}
                className="w-full py-2.5 rounded-full border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-2 hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" strokeWidth={1.6} />
                {lookupBusy ? 'Checking Status...' : 'Check Reservation Status'}
              </button>
            </form>
            {lookupError && <p className="mt-3 text-xs text-[#8B3A3A]">{lookupError}</p>}
            {lookupMessage && <p className="mt-3 text-xs text-[#2F5D46] font-medium">{lookupMessage}</p>}
            {lookupResult && (
              <div className="mt-5 p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[var(--accent-gold-strong)]">{lookupResult.referenceCode}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-strong)] uppercase font-semibold text-[10px]">
                    {lookupResult.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="font-serif text-xl text-[var(--text-primary)]">
                  {lookupResult.roomName} × {lookupResult.roomCount}
                </p>
                <p className="text-[var(--text-muted)] tabular-nums">
                  {formatDateDisplay(lookupResult.checkIn)} — {formatDateDisplay(lookupResult.checkOut)} · {formatPrice(lookupResult.totalAmountUsd)}
                </p>
                {lookupResult.rejectionReason && (
                  <p className="text-[#8B3A3A] pt-1">Note: {lookupResult.rejectionReason}</p>
                )}
                {lookupResult.infoRequestNote && (
                  <p className="text-[#8A6118] pt-1">Reception requests info: {lookupResult.infoRequestNote}</p>
                )}
                {['pending', 'confirmed'].includes(lookupResult.status) && (
                  <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                    <input
                      type="text"
                      value={lookupNote}
                      onChange={(e) => setLookupNote(e.target.value)}
                      placeholder="Optional note or cancellation reason..."
                      className="w-full px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleLiveRequest('modify')}
                        className="flex-1 py-2 rounded-full border border-[var(--border-strong)] text-[11px] font-medium cursor-pointer"
                      >
                        Request Change
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLiveRequest('cancel')}
                        className="flex-1 py-2 rounded-full border border-[#D8B4B4] text-[#8B3A3A] text-[11px] font-medium cursor-pointer"
                      >
                        Request Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--surface-canvas)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12 space-y-14">
        <div className="pb-10 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <SectionHeading
            kicker="Personal Guest Dashboard"
            title={`Welcome, ${guestUser.fullName}`}
            description={`${guestUser.email} · Stage 1 local session`}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openBookingModal()}
              className="px-5 py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
            >
              New Reservation
            </button>
            <button
              type="button"
              onClick={logoutGuest}
              className="px-4 py-2.5 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
              Sign Out
            </button>
          </div>
        </div>

        {/* Booking History & Modification/Cancellation Requests */}
        <section>
          <h2 className="font-serif text-3xl text-[var(--text-primary)] mb-5">
            Booking History & Requests
          </h2>
          <div className="rounded-3xl overflow-hidden divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-sm">
            {myBookings.map((res) => (
              <div key={res.id} className="p-6 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-[var(--accent-gold-strong)] tabular-nums">
                      {res.referenceCode} · {getReservationStatusLabel(res.status)}
                      {res.cancellationRequested ? ' · Cancellation Requested' : ''}
                    </p>
                    <h3 className="font-serif text-2xl text-[var(--text-primary)] mt-1">
                      {res.roomName} × {res.roomCount}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
                      {formatDateDisplay(res.checkIn)} — {formatDateDisplay(res.checkOut)} ·{' '}
                      {res.nights} nights · {res.adults} adults
                      {res.children ? `, ${res.children} children` : ''}
                    </p>
                  </div>

                  <div className="md:text-right">
                    <p className="font-serif text-2xl text-[var(--text-primary)] tabular-nums">
                      {formatPrice(res.totalAmountUsd)}
                    </p>
                    <div className="mt-2 flex flex-wrap md:justify-end gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setModTargetId(modTargetId === res.id ? null : res.id)
                        }
                        className="underline underline-offset-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Request Modification
                      </button>
                      {!res.cancellationRequested && res.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => requestReservationCancellation(res.id)}
                          className="underline underline-offset-4 text-[#8B3A3A] hover:opacity-80 cursor-pointer"
                        >
                          Request Cancellation
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {res.modificationNote && (
                  <p className="text-xs text-[var(--text-muted)] border-t border-[var(--border-hairline)] pt-3">
                    Latest note sent to front desk: {res.modificationNote}
                  </p>
                )}

                {modTargetId === res.id && (
                  <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={modNote}
                      onChange={(e) => setModNote(e.target.value)}
                      placeholder="Describe new dates, room type, or arrival change..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!modNote.trim()) return;
                        requestReservationModification(res.id, modNote.trim());
                        setModNote('');
                        setModTargetId(null);
                      }}
                      className="px-5 py-2 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
                    >
                      Send Request
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Preferences & Review Submission */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-sm p-7 space-y-4">
            <h2 className="font-serif text-2xl text-[var(--text-primary)]">
              Stay Preferences
            </h2>
            <textarea
              rows={3}
              value={guestUser.preferences}
              onChange={(e) =>
                updateGuestProfile({ preferences: e.target.value })
              }
              placeholder="Pillow preference, quiet floor, dietary notes..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
            />
            <p className="text-xs text-[var(--text-muted)]">
              Preferences save automatically in this local preview profile.
            </p>
          </div>

          <form
            onSubmit={handleReviewSubmit}
            className="lg:col-span-7 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-sm p-7 space-y-4"
          >
            <h2 className="font-serif text-2xl text-[var(--text-primary)]">
              Submit Guest Feedback
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Submitted reviews appear in the Admin Dashboard as unpublished
              drafts until reviewed and approved by hotel staff.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select
                value={reviewRoom}
                onChange={(e) => setReviewRoom(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating
                          ? 'fill-[#B08B4F] text-[#B08B4F]'
                          : 'text-[var(--border-strong)]'
                      }`}
                      strokeWidth={1.5}
                    />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              required
              rows={3}
              value={reviewQuote}
              onChange={(e) => setReviewQuote(e.target.value)}
              placeholder="Share your impression of your stay..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
            />
            <div className="flex items-center justify-between gap-4">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
              >
                Submit Review for Moderation
              </button>
              {reviewSubmitted && (
                <span className="text-xs text-[#2F5D46] font-medium">
                  Sent to Admin Review queue
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
