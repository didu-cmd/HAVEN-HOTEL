import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BedDouble,
  Bell,
  CalendarCheck,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Star,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { HOTEL_MEDIA } from '../../data/seedData';
import {
  AdminRole,
  GalleryItem,
  GuestReview,
  Reservation,
  ReservationStatus,
  RoomCategory,
} from '../../types/hotel';
import {
  addDaysIso,
  formatDateDisplay,
  getAvailableRoomCount,
  getReservationStatusLabel,
  getTodayIso,
} from '../../utils/booking';
import { Modal } from '../common/Modal';

type AdminSection =
  | 'overview'
  | 'analytics'
  | 'reservations'
  | 'rooms'
  | 'availability'
  | 'guests'
  | 'promos'
  | 'gallery'
  | 'reviews'
  | 'notifications'
  | 'content';

const NAV_ITEMS: { id: AdminSection; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'analytics', label: 'Revenue & Occupancy', icon: BarChart3 },
  { id: 'reservations', label: 'Reservations', icon: CalendarCheck },
  { id: 'rooms', label: 'Rooms & Rates', icon: BedDouble },
  { id: 'availability', label: 'Availability', icon: Search },
  { id: 'guests', label: 'Guest Directory', icon: Users },
  { id: 'promos', label: 'Promo Campaigns', icon: Tag },
  { id: 'gallery', label: 'Gallery Manager', icon: ImageIcon },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'content', label: 'Content & Settings', icon: FileText },
];

function getStatusTextClass(status: ReservationStatus): string {
  switch (status) {
    case 'confirmed':
    case 'checked_in':
      return 'text-[#2F5D46]';
    case 'pending_review':
      return 'text-[#8A6118]';
    case 'cancelled':
      return 'text-[#8B3A3A]';
    default:
      return 'text-[#6E6256]';
  }
}

export const AdminDashboard: React.FC = () => {
  const {
    navigate,
    hotelProfile,
    updateHotelProfile,
    rooms,
    addRoom,
    updateRoom,
    deleteRoom,
    facilities,
    updateFacility,
    gallery,
    addGalleryItem,
    deleteGalleryItem,
    reviews,
    addReview,
    updateReview,
    deleteReview,
    promoCodes,
    addPromoCode,
    togglePromoCode,
    deletePromoCode,
    reservations,
    updateReservationStatus,
    inquiries,
    markInquiryResponded,
    notifications,
    markAllNotificationsRead,
    adminRole,
    setAdminRole,
    formatPrice,
    resetDemoData,
  } = useHotel();

  const [section, setSection] = useState<AdminSection>('overview');
  const [resSearch, setResSearch] = useState('');
  const [resStatusFilter, setResStatusFilter] = useState<'all' | ReservationStatus>('all');
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [editingRoom, setEditingRoom] = useState<RoomCategory | null>(null);
  const [creatingRoom, setCreatingRoom] = useState(false);

  const today = getTodayIso();
  const [availCheckIn, setAvailCheckIn] = useState(addDaysIso(today, 1));
  const [availCheckOut, setAvailCheckOut] = useState(addDaysIso(today, 3));

  // New promo form
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoLabel, setPromoLabel] = useState('');
  const [promoPercent, setPromoPercent] = useState(10);
  const [promoMinNights, setPromoMinNights] = useState(1);

  // New gallery form
  const [galTitle, setGalTitle] = useState('');
  const [galCategory, setGalCategory] = useState<GalleryItem['category']>('Rooms & Suites');
  const [galImageUrl, setGalImageUrl] = useState<string>(HOTEL_MEDIA.roomDouble);

  // New review form
  const [newReviewName, setNewReviewName] = useState('');
  const [newReviewOrigin, setNewReviewOrigin] = useState('');
  const [newReviewStay, setNewReviewStay] = useState('Executive Suite');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewQuote, setNewReviewQuote] = useState('');
  const [newReviewPlaceholder, setNewReviewPlaceholder] = useState(false);

  const [contentSaved, setContentSaved] = useState(false);
  const [profileForm, setProfileForm] = useState(hotelProfile);

  useEffect(() => {
    setProfileForm(hotelProfile);
  }, [hotelProfile]);

  const totalInventory = useMemo(
    () => rooms.reduce((sum, r) => sum + r.totalInventory, 0),
    [rooms],
  );
  const activeReservations = useMemo(
    () => reservations.filter((r) => r.status !== 'cancelled' && r.status !== 'checked_out'),
    [reservations],
  );
  const occupiedCount = useMemo(
    () =>
      reservations
        .filter((r) => r.status === 'checked_in' || r.status === 'confirmed')
        .reduce((sum, r) => sum + r.roomCount, 0),
    [reservations],
  );
  const occupancyPct = totalInventory > 0 ? Math.min(100, Math.round((occupiedCount / totalInventory) * 100)) : 0;

  const sampleLedgerTotal = useMemo(
    () =>
      reservations
        .filter((r) => r.status !== 'cancelled')
        .reduce((sum, r) => sum + r.totalAmountUsd, 0),
    [reservations],
  );

  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const revenueByRoom = useMemo(() => {
    return rooms.map((room) => {
      const amount = reservations
        .filter((res) => res.roomId === room.id && res.status !== 'cancelled')
        .reduce((sum, res) => sum + res.totalAmountUsd, 0);
      return { name: room.name, amount };
    });
  }, [rooms, reservations]);
  const maxRoomRevenue = Math.max(100, ...revenueByRoom.map((r) => r.amount));

  const guestDirectory = useMemo(() => {
    const map = new Map<
      string,
      { name: string; email: string; phone: string; stays: number; totalUsd: number }
    >();
    reservations.forEach((res) => {
      const key = res.guestEmail.toLowerCase();
      const prev = map.get(key);
      if (prev) {
        prev.stays += 1;
        if (res.status !== 'cancelled') prev.totalUsd += res.totalAmountUsd;
      } else {
        map.set(key, {
          name: res.guestName,
          email: res.guestEmail,
          phone: res.guestPhone,
          stays: 1,
          totalUsd: res.status !== 'cancelled' ? res.totalAmountUsd : 0,
        });
      }
    });
    return Array.from(map.values());
  }, [reservations]);

  const filteredReservations = useMemo(() => {
    const q = resSearch.trim().toLowerCase();
    return reservations.filter((res) => {
      const matchesStatus = resStatusFilter === 'all' || res.status === resStatusFilter;
      const matchesQuery =
        !q ||
        res.referenceCode.toLowerCase().includes(q) ||
        res.guestName.toLowerCase().includes(q) ||
        res.roomName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [reservations, resSearch, resStatusFilter]);

  const handleSaveRoom = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get('name') || '').trim();
    if (!name) return;

    const payload: RoomCategory = {
      id: editingRoom ? editingRoom.id : `room-${Date.now()}`,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name,
      categoryLabel: String(form.get('categoryLabel') || 'Standard Stay').trim(),
      shortDescription: String(form.get('shortDescription') || '').trim(),
      fullDescription: String(form.get('shortDescription') || '').trim(),
      nightlyRateUsd: Math.max(1, Number(form.get('nightlyRateUsd') || 50)),
      isSampleRate: true,
      maxAdults: Math.max(1, Number(form.get('maxOccupancy') || 2)),
      maxChildren: 1,
      maxOccupancy: Math.max(1, Number(form.get('maxOccupancy') || 2)),
      bedConfiguration: String(form.get('bedConfiguration') || '1 Double Bed').trim(),
      sizeSqm: String(form.get('sizeSqm') || 'TBD').trim(),
      isSizePlaceholder: true,
      totalInventory: Math.max(0, Number(form.get('totalInventory') || 1)),
      availableOverride: form.get('availableOverride') === 'on',
      imageUrl: editingRoom?.imageUrl || HOTEL_MEDIA.roomDouble,
      imagePosition: editingRoom?.imagePosition || 'center',
      imageAlt: editingRoom?.imageAlt || `${name} photo`,
      isPlaceholderImage: true,
      amenities: String(form.get('amenities') || '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      featuredOnHome: form.get('featuredOnHome') === 'on',
    };

    if (editingRoom) {
      updateRoom(editingRoom.id, payload);
    } else {
      addRoom(payload);
    }
    setEditingRoom(null);
    setCreatingRoom(false);
  };

  const handleAddPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCodeInput.trim()) return;
    addPromoCode({
      code: promoCodeInput.trim().toUpperCase(),
      label: promoLabel.trim() || 'Seasonal Offer',
      description: `${promoPercent}% sample discount`,
      discountPercent: Math.min(80, Math.max(1, promoPercent)),
      minNights: Math.max(1, promoMinNights),
      active: true,
      expiresAt: addDaysIso(today, 90),
      isPlaceholder: true,
    });
    setPromoCodeInput('');
    setPromoLabel('');
  };

  const handleAddGallery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!galTitle.trim()) return;
    addGalleryItem({
      id: `gal-${Date.now()}`,
      title: galTitle.trim(),
      category: galCategory,
      imageUrl: galImageUrl,
      imagePosition: 'center',
      caption: 'Added via Operations Console (Stage 1 local preview).',
      isPlaceholder: true,
    });
    setGalTitle('');
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewName.trim() || !newReviewQuote.trim()) return;
    addReview({
      guestName: newReviewName.trim(),
      guestOrigin: newReviewOrigin.trim() || 'Hotel Guest',
      stayLabel: newReviewStay.trim() || 'Haven Hotel Stay',
      rating: newReviewRating,
      quote: newReviewQuote.trim(),
      published: true,
      isPlaceholder: newReviewPlaceholder,
    });
    setNewReviewName('');
    setNewReviewOrigin('');
    setNewReviewQuote('');
  };

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] flex flex-col lg:flex-row">
      {/* Sidebar rail */}
      <aside className="lg:w-[260px] shrink-0 bg-[#161311] text-[#E8E2D7] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/8">
        <div>
          <div className="px-6 py-5 border-b border-white/8">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="font-serif text-2xl text-[#FCFBF8] font-medium block cursor-pointer"
            >
              {hotelProfile.name}
            </button>
            <p className="text-[11px] text-[#DFBF86] mt-0.5 tracking-[0.12em]">
              Operations Console
            </p>
          </div>

          <nav className="flex lg:flex-col overflow-x-auto lg:overflow-visible px-3 py-3 lg:py-4 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/12 text-[#FCFBF8]'
                      : 'text-[#B8AEA0] hover:text-[#FCFBF8] hover:bg-white/6'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'notifications' && unreadNotifs > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-[#B08B4F]/25 text-[#DFBF86] tabular-nums">
                      {unreadNotifs}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block px-5 py-5 border-t border-white/8 space-y-3">
          <div className="text-[11px] text-[#9C9184]">
            <label className="flex items-center gap-1.5 mb-1.5 text-[#C7BCAE]">
              <Shield className="w-3.5 h-3.5" strokeWidth={1.5} />
              Role Preview (RBAC)
            </label>
            <select
              value={adminRole}
              onChange={(e) => setAdminRole(e.target.value as AdminRole)}
              className="w-full px-3 py-2 rounded-xl bg-white/8 border border-white/14 text-[#FCFBF8] text-xs"
            >
              <option value="manager" className="text-[#1D1916]">General Manager</option>
              <option value="front_desk" className="text-[#1D1916]">Front Desk Staff</option>
              <option value="content_editor" className="text-[#1D1916]">Content Editor</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full flex items-center gap-2 text-xs text-[#C7BCAE] hover:text-[#FAF8F4] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            Back to Public Website
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full flex items-center gap-2 text-xs text-[#9C9184] hover:text-[#E8E2D7] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
            Reset Sample Data
          </button>
        </div>
      </aside>

      {/* Main console viewport */}
      <main className="flex-1 min-w-0 flex flex-col">
        <header className="px-6 sm:px-8 lg:px-10 py-5 bg-[var(--surface-canvas)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.12em] text-[var(--accent-gold-strong)]">
              Stage 1 Local Preview · Role: {adminRole.replace('_', ' ')} · Backups activate in Stage 2
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl text-[var(--text-primary)] mt-0.5">
              {NAV_ITEMS.find((n) => n.id === section)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setEditingRoom(null);
                setCreatingRoom(true);
                setSection('rooms');
              }}
              className="px-5 py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
              Add Room
            </button>
          </div>
        </header>

        <div className="p-6 sm:p-8 lg:p-10 space-y-10 max-w-[1200px] w-full">
          {/* OVERVIEW */}
          {section === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-sm">
                  <p className="text-[11px] text-[var(--text-muted)]">Total Inventory</p>
                  <p className="mt-2 font-serif text-4xl tabular-nums">{totalInventory}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{rooms.length} categories</p>
                </div>
                <div className="p-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-sm">
                  <p className="text-[11px] text-[var(--text-muted)]">Occupancy (Sample)</p>
                  <p className="mt-2 font-serif text-4xl tabular-nums">{occupancyPct}%</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{occupiedCount} booked/in-house</p>
                </div>
                <div className="p-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-sm">
                  <p className="text-[11px] text-[var(--text-muted)]">Active Bookings</p>
                  <p className="mt-2 font-serif text-4xl tabular-nums">{activeReservations.length}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">Excluding cancelled</p>
                </div>
                <div className="p-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-sm">
                  <p className="text-[11px] text-[var(--text-muted)]">Sample Revenue</p>
                  <p className="mt-2 font-serif text-4xl tabular-nums">{formatPrice(sampleLedgerTotal)}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">Preview ledger total</p>
                </div>
              </div>

              <section>
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="w-4 h-4 text-[var(--accent-gold)]" strokeWidth={1.5} />
                  <h2 className="font-serif text-2xl">Recent Inquiries ({inquiries.length})</h2>
                </div>
                <div className="rounded-2xl overflow-hidden divide-y divide-[var(--border-hairline)] bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium">{inq.name} · {inq.subject}</p>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">{inq.email} · {inq.createdAt}</p>
                        <p className="text-sm text-[var(--text-secondary)] mt-2">{inq.message}</p>
                      </div>
                      {inq.status === 'new' ? (
                        <button
                          type="button"
                          onClick={() => markInquiryResponded(inq.id)}
                          className="px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] text-xs cursor-pointer shrink-0 hover:bg-[var(--surface-subtle)]"
                        >
                          Mark Responded
                        </button>
                      ) : (
                        <span className="text-xs text-[#2F5D46] font-medium shrink-0">Responded</span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* REVENUE & OCCUPANCY ANALYTICS */}
          {section === 'analytics' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6">
                  <p className="text-xs text-[var(--text-muted)]">Occupancy Rate (Sample)</p>
                  <p className="font-serif text-5xl mt-2 tabular-nums">{occupancyPct}%</p>
                  <div className="mt-4 h-3 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent-gold)] transition-all duration-500"
                      style={{ width: `${occupancyPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-3">
                    {occupiedCount} of {totalInventory} sample rooms currently confirmed or checked in.
                  </p>
                </div>

                <div className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6">
                  <p className="text-xs text-[var(--text-muted)]">Projected Sample Revenue</p>
                  <p className="font-serif text-5xl mt-2 tabular-nums">
                    {formatPrice(sampleLedgerTotal)}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-3">
                    Calculated from all non-cancelled Stage 1 preview reservations in your selected currency.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6 sm:p-8">
                <h2 className="font-serif text-2xl mb-6">Sample Revenue by Room Category</h2>
                <div className="space-y-4">
                  {revenueByRoom.map((item) => {
                    const pct = Math.max(2, Math.round((item.amount / maxRoomRevenue) * 100));
                    return (
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)]">{item.name}</span>
                          <span className="tabular-nums text-[var(--text-muted)]">{formatPrice(item.amount)}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--btn-primary-bg)] transition-all duration-500"
                            style={{ width: item.amount > 0 ? `${pct}%` : '0%' }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* RESERVATIONS & CHECK-IN/OUT */}
          {section === 'reservations' && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <input
                  type="text"
                  value={resSearch}
                  onChange={(e) => setResSearch(e.target.value)}
                  placeholder="Search reference, guest, or room..."
                  className="max-w-sm w-full px-4 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs"
                />
                <div className="flex flex-wrap gap-1 p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                  {(['all', 'pending_review', 'confirmed', 'checked_in', 'checked_out', 'cancelled'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setResStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-full text-xs cursor-pointer ${
                          resStatusFilter === st
                            ? 'bg-[var(--surface-elevated)] font-medium shadow-sm'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {st === 'all' ? 'All' : getReservationStatusLabel(st)}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4">Guest</th>
                      <th className="py-3 px-4">Dates</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4">Status / Check-in</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {filteredReservations.map((res) => (
                      <tr key={res.id}>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => setSelectedReservation(res)}
                            className="font-mono text-xs underline underline-offset-4 cursor-pointer"
                          >
                            {res.referenceCode}
                          </button>
                          {res.cancellationRequested && (
                            <span className="block text-[10px] text-[#8B3A3A] mt-0.5">
                              Cancellation requested
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium">{res.guestName}</p>
                          <p className="text-xs text-[var(--text-muted)]">{res.roomName} × {res.roomCount}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs tabular-nums whitespace-nowrap text-[var(--text-muted)]">
                          {res.checkIn} → {res.checkOut}
                        </td>
                        <td className="py-3.5 px-4 text-right font-medium tabular-nums">
                          {formatPrice(res.totalAmountUsd)}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={res.status}
                            onChange={(e) =>
                              updateReservationStatus(res.id, e.target.value as ReservationStatus)
                            }
                            className={`bg-transparent text-xs font-medium border border-[var(--border-strong)] px-2 py-1 cursor-pointer ${getStatusTextClass(
                              res.status,
                            )}`}
                          >
                            <option value="pending_review">Pending Review</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="checked_in">Checked In</option>
                            <option value="checked_out">Checked Out</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ROOMS & RATES */}
          {section === 'rooms' && (
            <div className="overflow-x-auto rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
                  <tr>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Sample Rate</th>
                    <th className="py-3 px-4 text-right">Inventory</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {rooms.map((room) => (
                    <tr key={room.id}>
                      <td className="py-3.5 px-4">
                        <p className="font-serif text-lg">{room.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">{room.bedConfiguration}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium tabular-nums">
                        {formatPrice(room.nightlyRateUsd)}/n
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums">{room.totalInventory}</td>
                      <td className="py-3.5 px-4 text-xs">
                        {room.availableOverride ? (
                          <span className="text-[#2F5D46]">Open</span>
                        ) : (
                          <span className="text-[#8B3A3A]">Paused</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setCreatingRoom(false);
                            setEditingRoom(room);
                          }}
                          className="text-xs underline underline-offset-4 mr-4 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => rooms.length > 1 && deleteRoom(room.id)}
                          aria-label={`Delete ${room.name}`}
                          className="text-[#8B3A3A] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" strokeWidth={1.5} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* AVAILABILITY */}
          {section === 'availability' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-5">
                <input
                  type="date"
                  value={availCheckIn}
                  onChange={(e) => setAvailCheckIn(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-transparent text-sm tabular-nums"
                />
                <input
                  type="date"
                  min={addDaysIso(availCheckIn, 1)}
                  value={availCheckOut}
                  onChange={(e) => setAvailCheckOut(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-transparent text-sm tabular-nums"
                />
              </div>

              <div className="overflow-x-auto rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-3 px-4">Room Category</th>
                      <th className="py-3 px-4 text-right">Dynamic USD Rate</th>
                      <th className="py-3 px-4 text-right">Inventory</th>
                      <th className="py-3 px-4 text-right">Open in Window</th>
                      <th className="py-3 px-4">Toggle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {rooms.map((room) => {
                      const openCount = getAvailableRoomCount(room, availCheckIn, availCheckOut, reservations);
                      return (
                        <tr key={room.id}>
                          <td className="py-3 px-4 font-serif text-lg">{room.name}</td>
                          <td className="py-3 px-4 text-right">
                            <input
                              type="number"
                              min={1}
                              value={room.nightlyRateUsd}
                              onChange={(e) =>
                                updateRoom(room.id, { nightlyRateUsd: Math.max(1, Number(e.target.value) || 1) })
                              }
                              className="w-20 px-2 py-1 text-right border border-[var(--border-strong)] bg-transparent text-xs tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <input
                              type="number"
                              min={0}
                              value={room.totalInventory}
                              onChange={(e) =>
                                updateRoom(room.id, { totalInventory: Math.max(0, Number(e.target.value) || 0) })
                              }
                              className="w-16 px-2 py-1 text-right border border-[var(--border-strong)] bg-transparent text-xs tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-4 text-right font-medium tabular-nums text-[#2F5D46]">
                            {openCount} open
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => updateRoom(room.id, { availableOverride: !room.availableOverride })}
                              className="px-3 py-1 border border-[var(--border-strong)] text-xs cursor-pointer"
                            >
                              {room.availableOverride ? 'Open' : 'Paused'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* GUEST DIRECTORY */}
          {section === 'guests' && (
            <div className="overflow-x-auto rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
                  <tr>
                    <th className="py-3 px-4">Guest Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4 text-right">Bookings</th>
                    <th className="py-3 px-4 text-right">Total Spend (Sample)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {guestDirectory.map((g) => (
                    <tr key={g.email}>
                      <td className="py-3.5 px-4 font-medium">{g.name}</td>
                      <td className="py-3.5 px-4 text-xs text-[var(--text-muted)]">{g.email}</td>
                      <td className="py-3.5 px-4 text-xs tabular-nums">{g.phone}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums">{g.stays}</td>
                      <td className="py-3.5 px-4 text-right font-medium tabular-nums">
                        {formatPrice(g.totalUsd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PROMO CAMPAIGNS */}
          {section === 'promos' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={handleAddPromo}
                className="lg:col-span-5 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6 space-y-4 self-start"
              >
                <h2 className="font-serif text-2xl">Create Promo Code</h2>
                <input
                  required
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. SPRING15)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] font-mono text-sm"
                />
                <input
                  value={promoLabel}
                  onChange={(e) => setPromoLabel(e.target.value)}
                  placeholder="Campaign name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={promoPercent}
                    onChange={(e) => setPromoPercent(Number(e.target.value))}
                    aria-label="Discount percent"
                    className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min={1}
                    value={promoMinNights}
                    onChange={(e) => setPromoMinNights(Number(e.target.value))}
                    aria-label="Minimum nights"
                    className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
                >
                  Save Promo Campaign
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl overflow-hidden divide-y divide-[var(--border-hairline)] bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm self-start">
                {promoCodes.map((p) => (
                  <div key={p.id} className="p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-medium">{p.code}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {p.label} · {p.discountPercent}% off · Min {p.minNights}n
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => togglePromoCode(p.id)}
                        className="text-xs underline underline-offset-4 cursor-pointer"
                      >
                        {p.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePromoCode(p.id)}
                        className="text-[#8B3A3A] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GALLERY MANAGER */}
          {section === 'gallery' && (
            <div className="space-y-8">
              <form
                onSubmit={handleAddGallery}
                className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
              >
                <input
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  placeholder="Photo title"
                  className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                />
                <select
                  value={galCategory}
                  onChange={(e) => setGalCategory(e.target.value as GalleryItem['category'])}
                  className="px-3 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                >
                  <option value="Rooms & Suites">Rooms & Suites</option>
                  <option value="Bathrooms">Bathrooms</option>
                  <option value="Dining & Lounge">Dining & Lounge</option>
                  <option value="Architecture">Architecture</option>
                  <option value="Details">Details</option>
                </select>
                <select
                  value={galImageUrl}
                  onChange={(e) => setGalImageUrl(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                >
                  <option value={HOTEL_MEDIA.heroArchitecture}>Twilight Facade</option>
                  <option value={HOTEL_MEDIA.heroLobby}>Lobby & Lounge Photo</option>
                  <option value={HOTEL_MEDIA.roomStandardDoubleNew}>Standard Double Photo</option>
                  <option value={HOTEL_MEDIA.roomDouble}>Deluxe Double Photo</option>
                  <option value={HOTEL_MEDIA.roomTwin}>Twin Room Photo</option>
                  <option value={HOTEL_MEDIA.roomSuite}>Executive Suite Photo</option>
                  <option value={HOTEL_MEDIA.roomFamilySuiteNew}>Family Room Photo</option>
                  <option value={HOTEL_MEDIA.diningCulinary}>Morning Coffee & Dining</option>
                  <option value={HOTEL_MEDIA.diningLounge}>Evening Bar Lounge</option>
                </select>
                <button
                  type="submit"
                  className="py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
                >
                  Add to Gallery
                </button>
              </form>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {gallery.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-sm overflow-hidden"
                  >
                    <div className="aspect-[4/3] overflow-hidden">
                      <img
                        src={g.imageUrl}
                        alt={g.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{g.title}</p>
                        <p className="text-[10px] text-[var(--text-muted)]">{g.category}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteGalleryItem(g.id)}
                        className="text-[#8B3A3A] shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REVIEWS */}
          {section === 'reviews' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={handleAddReview}
                className="lg:col-span-5 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6 space-y-4 self-start"
              >
                <h2 className="font-serif text-2xl">Add Testimonial</h2>
                <input
                  required
                  value={newReviewName}
                  onChange={(e) => setNewReviewName(e.target.value)}
                  placeholder="Guest name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                />
                <input
                  value={newReviewOrigin}
                  onChange={(e) => setNewReviewOrigin(e.target.value)}
                  placeholder="Stay type / origin"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={newReviewStay}
                    onChange={(e) => setNewReviewStay(e.target.value)}
                    placeholder="Room name"
                    className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                  />
                  <select
                    value={newReviewRating}
                    onChange={(e) => setNewReviewRating(Number(e.target.value))}
                    className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} / 5</option>
                    ))}
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  value={newReviewQuote}
                  onChange={(e) => setNewReviewQuote(e.target.value)}
                  placeholder="Guest quote"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                />
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newReviewPlaceholder}
                    onChange={(e) => setNewReviewPlaceholder(e.target.checked)}
                  />
                  Mark as placeholder sample
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
                >
                  Save Testimonial
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl overflow-hidden divide-y divide-[var(--border-hairline)] bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm self-start">
                {reviews.map((rev: GuestReview) => (
                  <div key={rev.id} className="p-5 space-y-2">
                    <div className="flex justify-between gap-4">
                      <div>
                        <p className="font-serif text-xl">{rev.guestName}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {rev.stayLabel} · {rev.rating}/5
                          {rev.isPlaceholder ? ' · Placeholder' : ' · Submitted'}
                        </p>
                      </div>
                      <div className="flex gap-3 text-xs shrink-0">
                        <button
                          type="button"
                          onClick={() => updateReview(rev.id, { published: !rev.published })}
                          className="underline cursor-pointer"
                        >
                          {rev.published ? 'Published' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteReview(rev.id)}
                          className="text-[#8B3A3A] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm italic text-[var(--text-secondary)]">“{rev.quote}”</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NOTIFICATIONS */}
          {section === 'notifications' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-xs underline underline-offset-4 cursor-pointer text-[var(--text-muted)]"
                >
                  Mark all as read
                </button>
              </div>
              <div className="rounded-2xl overflow-hidden divide-y divide-[var(--border-hairline)] bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm">
                {notifications.map((n) => (
                  <div key={n.id} className="p-5 flex justify-between gap-4">
                    <div>
                      <p className={`text-sm ${n.read ? 'text-[var(--text-muted)]' : 'font-medium text-[var(--text-primary)]'}`}>
                        {n.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-1">{n.detail}</p>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
                      {n.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CONTENT, CURRENCY & ANALYTICS SETTINGS */}
          {section === 'content' && (
            <div className="space-y-8">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateHotelProfile(profileForm);
                  setContentSaved(true);
                  setTimeout(() => setContentSaved(false), 3000);
                }}
                className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6 sm:p-8 space-y-5"
              >
                <div className="flex justify-between items-center pb-3 border-b border-[var(--border-hairline)]">
                  <h2 className="font-serif text-2xl">Hotel Content & Integration Settings</h2>
                  {contentSaved && <span className="text-xs text-[#2F5D46]">Saved locally</span>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    placeholder="Hotel name"
                    className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                  />
                  <input
                    value={profileForm.phoneDisplay}
                    onChange={(e) => setProfileForm({ ...profileForm, phoneDisplay: e.target.value })}
                    placeholder="Phone"
                    className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min={1}
                    value={profileForm.etbPerUsdRate}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        etbPerUsdRate: Math.max(1, Number(e.target.value) || 128),
                      })
                    }
                    placeholder="ETB per USD rate"
                    className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm tabular-nums"
                  />
                  <input
                    value={profileForm.analyticsMeasurementId}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        analyticsMeasurementId: e.target.value,
                      })
                    }
                    placeholder="GA4 Measurement ID (Stage 2 ready)"
                    className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] font-mono text-xs"
                  />
                </div>
                <input
                  value={profileForm.heroTitle}
                  onChange={(e) => setProfileForm({ ...profileForm, heroTitle: e.target.value })}
                  placeholder="Hero Headline"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                />
                <button
                  type="submit"
                  className="px-7 py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
                >
                  Save Settings Locally
                </button>
              </form>

              <div className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6">
                <h2 className="font-serif text-2xl mb-4">Facility Status</h2>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {facilities.map((fac) => (
                    <div key={fac.id} className="py-3 flex justify-between items-center gap-4">
                      <span className="text-sm font-medium">{fac.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateFacility(fac.id, {
                            status: fac.status === 'listed' ? 'pending_confirmation' : 'listed',
                          })
                        }
                        className="px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] text-xs cursor-pointer"
                      >
                        {fac.status === 'listed' ? 'Listed' : 'Pending Confirmation'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Reservation Detail Modal */}
      <Modal
        open={Boolean(selectedReservation)}
        onClose={() => setSelectedReservation(null)}
        title={selectedReservation?.referenceCode}
        subtitle={
          selectedReservation
            ? `${selectedReservation.roomName} · ${getReservationStatusLabel(selectedReservation.status)}`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {selectedReservation && (
          <div className="p-6 space-y-3 text-sm">
            <p><strong>Guest:</strong> {selectedReservation.guestName}</p>
            <p><strong>Email:</strong> {selectedReservation.guestEmail}</p>
            <p><strong>Phone:</strong> {selectedReservation.guestPhone}</p>
            <p><strong>Stay:</strong> {formatDateDisplay(selectedReservation.checkIn)} — {formatDateDisplay(selectedReservation.checkOut)}</p>
            <p><strong>Total:</strong> {formatPrice(selectedReservation.totalAmountUsd)}</p>
            {selectedReservation.modificationNote && (
              <p className="text-xs text-[#8A6118] pt-2 border-t border-[var(--border-hairline)]">
                Guest note: {selectedReservation.modificationNote}
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Room Editor Modal */}
      <Modal
        open={creatingRoom || Boolean(editingRoom)}
        onClose={() => {
          setCreatingRoom(false);
          setEditingRoom(null);
        }}
        title={editingRoom ? `Edit ${editingRoom.name}` : 'New Room Category'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveRoom} className="p-6 space-y-4">
          <input
            name="name"
            required
            defaultValue={editingRoom?.name || ''}
            placeholder="Room name"
            className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
          />
          <div className="grid grid-cols-3 gap-3">
            <input
              name="nightlyRateUsd"
              type="number"
              defaultValue={editingRoom?.nightlyRateUsd ?? 55}
              placeholder="USD/night"
              className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm tabular-nums"
            />
            <input
              name="totalInventory"
              type="number"
              defaultValue={editingRoom?.totalInventory ?? 4}
              placeholder="Inventory"
              className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm tabular-nums"
            />
            <input
              name="maxOccupancy"
              type="number"
              defaultValue={editingRoom?.maxOccupancy ?? 2}
              placeholder="Guests"
              className="px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm tabular-nums"
            />
          </div>
          <input
            name="bedConfiguration"
            defaultValue={editingRoom?.bedConfiguration || '1 Queen Bed'}
            placeholder="Bed setup"
            className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
          />
          <input
            name="sizeSqm"
            defaultValue={editingRoom?.sizeSqm || '26 m² (est.)'}
            placeholder="Room size"
            className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
          />
          <textarea
            name="shortDescription"
            rows={2}
            defaultValue={editingRoom?.shortDescription || ''}
            placeholder="Description"
            className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
          />
          <textarea
            name="amenities"
            rows={3}
            defaultValue={editingRoom?.amenities.join('\n') || 'Private en-suite bathroom\nDaily housekeeping'}
            className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
          />
          <div className="flex gap-5 text-xs">
            <label className="flex items-center gap-2">
              <input name="availableOverride" type="checkbox" defaultChecked={editingRoom ? editingRoom.availableOverride : true} />
              Open
            </label>
            <label className="flex items-center gap-2">
              <input name="featuredOnHome" type="checkbox" defaultChecked={editingRoom ? editingRoom.featuredOnHome : false} />
              Featured
            </label>
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
          >
            Save Room Category
          </button>
        </form>
      </Modal>
    </div>
  );
};
