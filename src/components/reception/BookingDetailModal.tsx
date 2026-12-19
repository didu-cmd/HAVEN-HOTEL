import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Mail,
  MessageSquare,
  Printer,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  approveBooking,
  AuditLogEntry,
  cancelBooking,
  checkInBooking,
  checkOutBooking,
  fetchReceptionBookingDetail,
  PaymentStatus,
  rejectBooking,
  requestBookingInfo,
  ServerReservation,
  updateBookingNotes,
} from '../../services/api';
import { formatDateDisplay } from '../../utils/booking';
import { Modal } from '../common/Modal';

interface BookingDetailModalProps {
  reservationId: string | null;
  onClose: () => void;
  onChanged: () => void;
}

export function StatusBadge({ status }: { status: ServerReservation['status'] }) {
  const styles: Record<ServerReservation['status'], string> = {
    pending: 'bg-[#F8F1E1] text-[#8A6118] border-[#E4D1A5]',
    confirmed: 'bg-[#E9F2EC] text-[#2F5D46] border-[#C1D8C9]',
    checked_in: 'bg-[#E6EEF6] text-[#264B6E] border-[#BDD0E3]',
    checked_out: 'bg-[#EFEBE3] text-[#534A41] border-[#D7CFC1]',
    rejected: 'bg-[#F9F0F0] text-[#8B3A3A] border-[#E6CECE]',
    cancelled: 'bg-[#F4F1EC] text-[#7A6F63] border-[#D8D0C5]',
  };
  const labels: Record<ServerReservation['status'], string> = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    checked_in: 'Checked In',
    checked_out: 'Checked Out',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] font-semibold uppercase tracking-[0.06em] ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

export const BookingDetailModal: React.FC<BookingDetailModalProps> = ({
  reservationId,
  onClose,
  onChanged,
}) => {
  const [booking, setBooking] = useState<ServerReservation | null>(null);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [availability, setAvailability] = useState<{
    roomName: string;
    requestedUnits: number;
    availableUnitsForDates: number;
    canApprove: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [internalNotes, setInternalNotes] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [infoNote, setInfoNote] = useState('');
  const [showInfoBox, setShowInfoBox] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelBox, setShowCancelBox] = useState(false);

  const loadDetail = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchReceptionBookingDetail(id);
      setBooking(res.booking);
      setAuditLog(res.auditLog);
      setAvailability(res.availabilityCheck);
      setInternalNotes(res.booking.internalNotes || '');
      setPaymentStatus(res.booking.paymentStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reservation details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (reservationId) {
      setNotice(null);
      setShowRejectBox(false);
      setShowInfoBox(false);
      setShowCancelBox(false);
      setRejectReason('');
      setInfoNote('');
      setCancelReason('');
      loadDetail(reservationId);
    }
  }, [reservationId]);

  const runAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    if (!booking) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(successMsg);
      await loadDetail(booking.id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(reservationId)}
      onClose={onClose}
      title={booking ? `Reservation ${booking.referenceCode}` : 'Reservation Details'}
      subtitle={
        booking
          ? `${booking.guestName} · Submitted ${new Date(booking.createdAt).toLocaleString()}`
          : 'Loading reservation record...'
      }
      maxWidthClass="max-w-4xl"
    >
      <div className="p-6 sm:p-8 space-y-6">
        {loading && !booking && (
          <div className="py-12 text-center text-sm text-[var(--text-muted)]">
            Loading booking details...
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-2 px-4 py-3 rounded-xl bg-[#F9F0F0] border border-[#E6CECE] text-xs text-[#8B3A3A]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.6} />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#E9F2EC] border border-[#C1D8C9] text-xs text-[#2F5D46]">
            <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.6} />
            <span>{notice}</span>
          </div>
        )}

        {booking && (
          <>
            {/* Status + Availability Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={booking.status} />
                {booking.cancellationRequested && booking.status !== 'cancelled' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F9F0F0] border border-[#E6CECE] text-[10px] font-semibold uppercase text-[#8B3A3A]">
                    Cancellation Requested
                  </span>
                )}
                {availability && booking.status === 'pending' && (
                  <span className={`px-3 py-1 rounded-full text-[11px] font-medium ${availability.canApprove ? 'bg-[#E9F2EC] text-[#2F5D46]' : 'bg-[#F9F0F0] text-[#8B3A3A]'}`}>
                    {availability.availableUnitsForDates} unit(s) free for dates ({availability.requestedUnits} requested)
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--border-strong)] text-xs font-medium hover:bg-[var(--surface-subtle)] cursor-pointer print:hidden"
              >
                <Printer className="w-3.5 h-3.5" strokeWidth={1.6} />
                Print Summary
              </button>
            </div>

            {/* Guest & Stay Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[var(--surface-subtle)]/60 border border-[var(--border-hairline)] p-5 space-y-2.5 text-sm">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-strong)]">
                  Guest Information
                </p>
                <p className="font-serif text-2xl text-[var(--text-primary)]">{booking.guestName}</p>
                <p className="text-xs text-[var(--text-secondary)]">Email: {booking.guestEmail}</p>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">Phone: {booking.guestPhone}</p>
                {booking.specialRequests && (
                  <div className="pt-2 border-t border-[var(--border-hairline)]">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                      Special Requests
                    </p>
                    <p className="text-xs text-[var(--text-primary)] mt-1 leading-relaxed">
                      {booking.specialRequests}
                    </p>
                  </div>
                )}
                {booking.modificationNote && (
                  <div className="pt-2 border-t border-[var(--border-hairline)]">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8A6118]">
                      Guest Request Note
                    </p>
                    <p className="text-xs text-[var(--text-primary)] mt-1">{booking.modificationNote}</p>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[var(--surface-subtle)]/60 border border-[var(--border-hairline)] p-5 space-y-2.5 text-xs">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-strong)]">
                  Reservation Summary
                </p>
                <p className="font-serif text-2xl text-[var(--text-primary)]">
                  {booking.roomName} × {booking.roomCount}
                </p>
                <div className="grid grid-cols-2 gap-y-2 pt-1 text-[var(--text-secondary)] tabular-nums">
                  <span className="text-[var(--text-muted)]">Check-In:</span>
                  <span className="font-medium text-[var(--text-primary)]">{formatDateDisplay(booking.checkIn)}</span>
                  <span className="text-[var(--text-muted)]">Check-Out:</span>
                  <span className="font-medium text-[var(--text-primary)]">{formatDateDisplay(booking.checkOut)}</span>
                  <span className="text-[var(--text-muted)]">Duration:</span>
                  <span>{booking.nights} night(s)</span>
                  <span className="text-[var(--text-muted)]">Guests:</span>
                  <span>{booking.adults} adults{booking.children > 0 ? `, ${booking.children} children` : ''}</span>
                  <span className="text-[var(--text-muted)]">Total Price:</span>
                  <span className="font-semibold text-[var(--text-primary)] text-sm">${booking.totalAmountUsd.toFixed(0)} USD</span>
                </div>
                {booking.approvedBy && (
                  <p className="pt-2 border-t border-[var(--border-hairline)] text-[#2F5D46]">
                    Approved by {booking.approvedBy} · {booking.approvedAt ? new Date(booking.approvedAt).toLocaleString() : ''}
                  </p>
                )}
                {booking.actualCheckInAt && (
                  <p className="text-[#264B6E]">
                    Actual Check-In: {new Date(booking.actualCheckInAt).toLocaleString()}
                  </p>
                )}
                {booking.actualCheckOutAt && (
                  <p className="text-[var(--text-muted)]">
                    Actual Check-Out: {new Date(booking.actualCheckOutAt).toLocaleString()}
                  </p>
                )}
                {booking.rejectionReason && (
                  <p className="pt-2 border-t border-[var(--border-hairline)] text-[#8B3A3A]">
                    Reason: {booking.rejectionReason}
                  </p>
                )}
              </div>
            </div>

            {/* Guest Notification Log */}
            {booking.guestNotificationSummary && (
              <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                <Mail className="w-4 h-4 text-[var(--accent-gold)] shrink-0 mt-0.5" strokeWidth={1.6} />
                <div>
                  <p className="font-medium text-[var(--text-primary)]">Guest Notification Recorded</p>
                  <p className="mt-0.5">{booking.guestNotificationSummary}</p>
                </div>
              </div>
            )}

            {/* Primary Reception Actions */}
            <div className="flex flex-wrap items-center gap-3 print:hidden">
              {booking.status === 'pending' && (
                <>
                  <button
                    type="button"
                    disabled={busy || (availability !== null && !availability.canApprove)}
                    onClick={() =>
                      runAction(
                        () => approveBooking(booking.id),
                        'Reservation approved, inventory locked, and confirmation notification recorded.',
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#2F5D46] text-white text-xs font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.7} />
                    Approve & Confirm
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setShowRejectBox((p) => !p);
                      setShowInfoBox(false);
                      setShowCancelBox(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#8B3A3A] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" strokeWidth={1.7} />
                    Reject Request
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setShowInfoBox((p) => !p);
                      setShowRejectBox(false);
                      setShowCancelBox(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[var(--border-strong)] text-xs font-medium hover:bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.6} />
                    Request Info
                  </button>
                </>
              )}

              {booking.status === 'confirmed' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => checkInBooking(booking.id),
                      'Guest marked as Checked In with timestamp recorded.',
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#264B6E] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" strokeWidth={1.7} />
                  Check In Guest
                </button>
              )}

              {booking.status === 'checked_in' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => checkOutBooking(booking.id),
                      'Guest marked as Checked Out with timestamp recorded.',
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D1916] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={1.7} />
                  Check Out Guest
                </button>
              )}

              {['pending', 'confirmed'].includes(booking.status) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setShowCancelBox((p) => !p);
                    setShowRejectBox(false);
                    setShowInfoBox(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#D8B4B4] text-[#8B3A3A] text-xs font-medium hover:bg-[#F9F0F0] cursor-pointer"
                >
                  Cancel Reservation
                </button>
              )}
            </div>

            {/* Expandable Reason Forms */}
            {showRejectBox && (
              <div className="p-4 rounded-2xl bg-[#F9F0F0] border border-[#E6CECE] space-y-3 print:hidden">
                <label className="block text-xs font-semibold text-[#8B3A3A]">
                  Rejection Reason (Required)
                </label>
                <textarea
                  rows={2}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Explain why this request cannot be confirmed..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D8B4B4] text-xs text-[#1D1916]"
                />
                <button
                  type="button"
                  disabled={busy || !rejectReason.trim()}
                  onClick={() =>
                    runAction(async () => {
                      await rejectBooking(booking.id, rejectReason.trim());
                      setShowRejectBox(false);
                    }, 'Reservation rejected and reason recorded.')
                  }
                  className="px-5 py-2 rounded-full bg-[#8B3A3A] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Confirm Rejection
                </button>
              </div>
            )}

            {showInfoBox && (
              <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-strong)] space-y-3 print:hidden">
                <label className="block text-xs font-semibold text-[var(--text-primary)]">
                  Additional Information Needed from Guest
                </label>
                <textarea
                  rows={2}
                  value={infoNote}
                  onChange={(e) => setInfoNote(e.target.value)}
                  placeholder="e.g., Expected arrival time, ID confirmation, airport transfer..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  disabled={busy || !infoNote.trim()}
                  onClick={() =>
                    runAction(async () => {
                      await requestBookingInfo(booking.id, infoNote.trim());
                      setShowInfoBox(false);
                    }, 'Information request logged for guest.')
                  }
                  className="px-5 py-2 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Send Info Request
                </button>
              </div>
            )}

            {showCancelBox && (
              <div className="p-4 rounded-2xl bg-[#F9F0F0] border border-[#E6CECE] space-y-3 print:hidden">
                <label className="block text-xs font-semibold text-[#8B3A3A]">
                  Cancellation Reason
                </label>
                <textarea
                  rows={2}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Guest request, no-show, schedule change..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D8B4B4] text-xs text-[#1D1916]"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      await cancelBooking(booking.id, cancelReason.trim() || 'Cancelled by reception.');
                      setShowCancelBox(false);
                    }, 'Reservation cancelled and room inventory released.')
                  }
                  className="px-5 py-2 rounded-full bg-[#8B3A3A] text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Cancellation
                </button>
              </div>
            )}

            {/* Payment & Internal Staff Notes */}
            <div className="pt-5 border-t border-[var(--border-hairline)] grid grid-cols-1 md:grid-cols-12 gap-5 print:hidden">
              <div className="md:col-span-4 space-y-2">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="deposit_paid">Deposit Paid</option>
                  <option value="paid">Paid in Full</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              <div className="md:col-span-8 space-y-2">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  Internal Staff Notes (Never visible to guests)
                </label>
                <textarea
                  rows={2}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Room assignment preference, VIP arrival notes, balance reminder..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => updateBookingNotes(booking.id, { internalNotes, paymentStatus }),
                      'Internal notes and payment status saved.',
                    )
                  }
                  className="px-5 py-2 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
                >
                  Save Staff Notes
                </button>
              </div>
            </div>

            {/* Immutable Audit History */}
            <div className="pt-5 border-t border-[var(--border-hairline)]">
              <h4 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] mb-3">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.6} />
                Reservation Audit History
              </h4>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {auditLog.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No audit events recorded yet.</p>
                ) : (
                  auditLog.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-3 rounded-xl bg-[var(--surface-subtle)]/60 border border-[var(--border-hairline)] text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">{entry.action.replace(/_/g, ' ')}</span>
                        <span className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                          {new Date(entry.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-[var(--text-secondary)] mt-0.5">{entry.details}</p>
                      <p className="text-[10px] text-[var(--text-muted)] mt-1">
                        By {entry.actorName} ({entry.actorRole})
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
