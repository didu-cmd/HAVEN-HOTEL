import React, { useCallback, useEffect, useState } from 'react';
import {
  BedDouble,
  Bell,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import {
  approveBooking,
  checkInBooking,
  checkOutBooking,
  createStaffAccount,
  DashboardMetrics,
  fetchReceptionBookings,
  fetchReceptionDashboard,
  fetchReceptionNotifications,
  fetchReceptionRooms,
  fetchSseTicket,
  fetchStaffList,
  markAllReceptionNotificationsRead,
  markReceptionNotificationRead,
  ReceptionRoomStatus,
  ReceptionStaffMember,
  RoomOperationalStatus,
  ServerNotification,
  ServerReservation,
  updateReceptionRoom,
} from '../../services/api';
import { formatDateDisplay } from '../../utils/booking';
import { BookingDetailModal, StatusBadge } from './BookingDetailModal';

type ReceptionTab =
  | 'overview'
  | 'bookings'
  | 'desk'
  | 'rooms'
  | 'notifications'
  | 'staff';

interface ReceptionDashboardProps {
  staff: ReceptionStaffMember;
  onLogout: () => void;
  onExitToSite: () => void;
}

export const ReceptionDashboard: React.FC<ReceptionDashboardProps> = ({
  staff,
  onLogout,
  onExitToSite,
}) => {
  const { theme, toggleTheme } = useHotel();
  const [tab, setTab] = useState<ReceptionTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [recentPending, setRecentPending] = useState<ServerReservation[]>([]);
  const [expectedArrivals, setExpectedArrivals] = useState<ServerReservation[]>([]);
  const [stayingNow, setStayingNow] = useState<ServerReservation[]>([]);
  const [todayIso, setTodayIso] = useState('');

  const [bookings, setBookings] = useState<ServerReservation[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'created_at' | 'check_in'>('created_at');

  const [rooms, setRooms] = useState<ReceptionRoomStatus[]>([]);
  const [notifications, setNotifications] = useState<ServerNotification[]>([]);
  const [upcomingArrivals, setUpcomingArrivals] = useState<
    { id: string; referenceCode: string; guestName: string; roomName: string; date: string; roomCount: number }[]
  >([]);
  const [upcomingDepartures, setUpcomingDepartures] = useState<
    { id: string; referenceCode: string; guestName: string; roomName: string; date: string; roomCount: number }[]
  >([]);

  const [staffList, setStaffList] = useState<ReceptionStaffMember[]>([]);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffUser, setNewStaffUser] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'receptionist' | 'manager'>('receptionist');

  const [selectedReservationId, setSelectedReservationId] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4000);
  };

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    setErrorBanner(null);
    try {
      const [dash, list, roomData, notifData] = await Promise.all([
        fetchReceptionDashboard(),
        fetchReceptionBookings({
          status: statusFilter,
          search: searchQuery.trim() || undefined,
          sort: sortBy,
        }),
        fetchReceptionRooms(),
        fetchReceptionNotifications(),
      ]);
      setTodayIso(dash.today);
      setMetrics(dash.metrics);
      setRecentPending(dash.recentPending);
      setExpectedArrivals(dash.expectedArrivalsToday);
      setStayingNow(dash.stayingNow);
      setBookings(list.bookings);
      setRooms(roomData.rooms);
      setNotifications(notifData.notifications);
      setUpcomingArrivals(notifData.upcomingArrivals);
      setUpcomingDepartures(notifData.upcomingDepartures);

      if (staff.role === 'manager') {
        fetchStaffList()
          .then((res) => setStaffList(res.staff))
          .catch(() => {});
      }
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 401) {
        onLogout();
        return;
      }
      setErrorBanner(e.message || 'Unable to sync reception data.');
    } finally {
      setRefreshing(false);
    }
  }, [statusFilter, searchQuery, sortBy, staff.role, onLogout]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Real-time Server-Sent Events (authenticated via single-use ticket)
  useEffect(() => {
    let source: EventSource | null = null;
    let cancelled = false;

    const connect = async () => {
      try {
        const { ticket } = await fetchSseTicket();
        if (cancelled) return;
        source = new EventSource(`/api/reception/stream?ticket=${encodeURIComponent(ticket)}`);
        source.addEventListener('connected', () => {
          setLiveConnected(true);
        });
        source.addEventListener('booking_created', (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              booking?: ServerReservation;
            };
            if (payload.booking) {
              showToast(`New booking request: ${payload.booking.referenceCode} (${payload.booking.guestName})`);
            }
          } catch {
            // ignore malformed event
          }
          refreshAll();
        });
        source.addEventListener('booking_updated', () => {
          refreshAll();
        });
        source.addEventListener('room_updated', () => {
          refreshAll();
        });
        source.onerror = () => {
          setLiveConnected(false);
        };
      } catch {
        setLiveConnected(false);
      }
    };

    connect();
    return () => {
      cancelled = true;
      source?.close();
    };
  }, [refreshAll]);

  const handleQuickApprove = async (id: string) => {
    try {
      await approveBooking(id);
      showToast('Reservation approved & room inventory reserved.');
      refreshAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Approval failed.');
    }
  };

  const handleQuickCheckIn = async (id: string) => {
    try {
      await checkInBooking(id);
      showToast('Guest checked in successfully.');
      refreshAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Check-in failed.');
    }
  };

  const handleQuickCheckOut = async (id: string) => {
    try {
      await checkOutBooking(id);
      showToast('Guest checked out successfully.');
      refreshAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Check-out failed.');
    }
  };

  const handleRoomUpdate = async (
    roomId: string,
    patch: {
      operationalStatus?: RoomOperationalStatus;
      maintenanceRooms?: number;
      availableOverride?: boolean;
      statusNote?: string;
    },
  ) => {
    try {
      await updateReceptionRoom(roomId, patch);
      showToast('Room inventory updated.');
      refreshAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update room.');
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createStaffAccount({
        displayName: newStaffName.trim(),
        username: newStaffUser.trim().toLowerCase(),
        role: newStaffRole,
        password: newStaffPassword,
      });
      setNewStaffName('');
      setNewStaffUser('');
      setNewStaffPassword('');
      showToast('Staff account created with encrypted password.');
      refreshAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to create staff account.');
    }
  };

  const navItems: { id: ReceptionTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" strokeWidth={1.6} /> },
    {
      id: 'bookings',
      label: 'Bookings',
      icon: <ClipboardList className="w-4 h-4" strokeWidth={1.6} />,
      badge: metrics?.pendingCount || undefined,
    },
    { id: 'desk', label: 'Check-In / Out', icon: <CalendarCheck className="w-4 h-4" strokeWidth={1.6} /> },
    { id: 'rooms', label: 'Rooms & Status', icon: <BedDouble className="w-4 h-4" strokeWidth={1.6} /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="w-4 h-4" strokeWidth={1.6} />,
      badge: metrics?.unreadNotifications || undefined,
    },
    ...(staff.role === 'manager'
      ? [{ id: 'staff' as ReceptionTab, label: 'Staff Access', icon: <Users className="w-4 h-4" strokeWidth={1.6} /> }]
      : []),
  ];

  const kpiCards = metrics
    ? [
        { label: 'Total Bookings', value: metrics.totalBookings, tone: 'text-[var(--text-primary)]' },
        { label: 'Pending Requests', value: metrics.pendingCount, tone: 'text-[#8A6118]' },
        { label: 'Approved Reservations', value: metrics.confirmedCount, tone: 'text-[#2F5D46]' },
        { label: "Today's Check-Ins", value: metrics.todaysCheckIns, tone: 'text-[#264B6E]' },
        { label: "Today's Check-Outs", value: metrics.todaysCheckOuts, tone: 'text-[var(--text-primary)]' },
        { label: 'Occupied Rooms', value: metrics.occupiedRooms, tone: 'text-[#264B6E]' },
        { label: 'Available Rooms', value: metrics.availableRooms, tone: 'text-[#2F5D46]' },
        { label: 'Cancelled Reservations', value: metrics.cancelledCount, tone: 'text-[#8B3A3A]' },
      ]
    : [];

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#161311] text-[#F5F1EA] border-r border-white/10 p-5 print:hidden">
        <div className="flex items-center gap-3 pb-6 border-b border-white/10">
          <span className="w-9 h-9 rounded-full border border-[#DFBF86]/60 text-[#DFBF86] flex items-center justify-center font-serif text-lg shrink-0">
            H
          </span>
          <div className="min-w-0">
            <p className="font-serif text-xl leading-none truncate">Haven Hotel</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#DFBF86] mt-1">
              Reception Portal
            </p>
          </div>
        </div>

        <nav className="mt-6 space-y-1.5 flex-1">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#FCFBF8] text-[#1D1916] shadow-sm'
                    : 'text-[#C9BFAF] hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      active ? 'bg-[#B08B4F] text-white' : 'bg-[#B08B4F]/25 text-[#DFBF86]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-5 border-t border-white/10 space-y-3 text-xs">
          <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
            <p className="font-medium text-[#FCFBF8] truncate">{staff.displayName}</p>
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#DFBF86] mt-0.5">
              {staff.role}
            </p>
          </div>
          <button
            type="button"
            onClick={onExitToSite}
            className="w-full py-2 rounded-xl border border-white/15 text-[#C9BFAF] hover:text-white hover:border-[#C8A56A] cursor-pointer"
          >
            View Public Website
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-2 rounded-xl bg-[#8B3A3A]/85 hover:bg-[#8B3A3A] text-white inline-flex items-center justify-center gap-1.5 font-medium cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-[#161311] text-[#F5F1EA] flex flex-col p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-5 border-b border-white/10">
              <span className="font-serif text-xl">Haven Reception</span>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="mt-5 space-y-1.5 flex-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-medium ${
                    tab === item.id ? 'bg-[#FCFBF8] text-[#1D1916]' : 'text-[#C9BFAF]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#B08B4F] text-white text-[10px] font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-2.5 rounded-xl bg-[#8B3A3A] text-white text-xs font-medium"
            >
              Sign Out
            </button>
          </aside>
        </div>
      )}

      {/* Main Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[var(--surface-ivory)]/92 backdrop-blur-md border-b border-[var(--border-hairline)] px-5 sm:px-8 h-16 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-hairline)]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h1 className="font-serif text-xl sm:text-2xl leading-none capitalize">
                {tab === 'desk' ? 'Check-In & Check-Out' : tab === 'rooms' ? 'Rooms & Inventory' : tab}
              </h1>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                {todayIso ? `Operating Date: ${formatDateDisplay(todayIso)}` : 'Haven Hotel Reception'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border ${
                liveConnected
                  ? 'bg-[#E9F2EC] text-[#2F5D46] border-[#C1D8C9]'
                  : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border-[var(--border-hairline)]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${liveConnected ? 'bg-[#2F5D46]' : 'bg-[var(--text-muted)]'}`} />
              {liveConnected ? 'Live' : 'Sync'}
            </span>
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              className="p-2 rounded-full border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              aria-label="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" strokeWidth={1.6} /> : <Sun className="w-4 h-4" strokeWidth={1.6} />}
            </button>
            <button
              type="button"
              onClick={() => setTab('notifications')}
              className="relative p-2 rounded-full border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" strokeWidth={1.6} />
              {(metrics?.unreadNotifications || 0) > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#B08B4F] text-white text-[9px] font-bold flex items-center justify-center">
                  {metrics!.unreadNotifications > 9 ? '9+' : metrics!.unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Feedback Banners */}
        <div className="px-5 sm:px-8 pt-4 space-y-2 print:hidden">
          {toast && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#1D1916] text-[#FCFBF8] text-xs shadow-lg">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#DFBF86]" strokeWidth={1.6} />
                {toast}
              </span>
              <button type="button" onClick={() => setToast(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {errorBanner && (
            <div role="alert" className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#F9F0F0] border border-[#E6CECE] text-[#8B3A3A] text-xs">
              <span>{errorBanner}</span>
              <button type="button" onClick={() => setErrorBanner(null)} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Main Content */}
        <main className="flex-1 p-5 sm:p-8 space-y-8 max-w-[1440px] w-full mx-auto">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {kpiCards.map((card) => (
                  <div
                    key={card.label}
                    className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-5"
                  >
                    <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
                      {card.label}
                    </p>
                    <p className={`font-serif text-4xl mt-2 tabular-nums ${card.tone}`}>
                      {card.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Pending Approvals */}
                <section className="xl:col-span-7 rounded-3xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
                    <h2 className="font-serif text-2xl">Pending Booking Requests</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('pending');
                        setTab('bookings');
                      }}
                      className="text-xs text-[var(--accent-gold-strong)] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {recentPending.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                      No pending booking requests right now. New website bookings appear here automatically.
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--border-hairline)]">
                      {recentPending.map((res) => (
                        <div key={res.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-[var(--accent-gold-strong)]">
                                {res.referenceCode}
                              </span>
                              <StatusBadge status={res.status} />
                            </div>
                            <p className="font-medium text-sm">{res.guestName}</p>
                            <p className="text-xs text-[var(--text-muted)] tabular-nums">
                              {res.roomName} × {res.roomCount} · {formatDateDisplay(res.checkIn)} — {formatDateDisplay(res.checkOut)} · ${res.totalAmountUsd.toFixed(0)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleQuickApprove(res.id)}
                              className="px-4 py-2 rounded-full bg-[#2F5D46] text-white text-xs font-semibold cursor-pointer hover:opacity-90"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedReservationId(res.id)}
                              className="px-4 py-2 rounded-full border border-[var(--border-strong)] text-xs font-medium cursor-pointer hover:bg-[var(--surface-subtle)]"
                            >
                              Review
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Today's Arrivals */}
                <section className="xl:col-span-5 rounded-3xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
                    <h2 className="font-serif text-2xl">Expected Arrivals Today</h2>
                    <button
                      type="button"
                      onClick={() => setTab('desk')}
                      className="text-xs text-[var(--accent-gold-strong)] hover:underline cursor-pointer"
                    >
                      Open desk
                    </button>
                  </div>
                  {expectedArrivals.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                      No confirmed arrivals scheduled for today.
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--border-hairline)]">
                      {expectedArrivals.map((res) => (
                        <div key={res.id} className="p-5 flex items-center justify-between gap-3">
                          <div>
                            <p className="font-medium text-sm">{res.guestName}</p>
                            <p className="text-xs text-[var(--text-muted)]">
                              {res.roomName} × {res.roomCount} · {res.referenceCode}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickCheckIn(res.id)}
                            className="px-4 py-2 rounded-full bg-[#264B6E] text-white text-xs font-semibold cursor-pointer hover:opacity-90"
                          >
                            Check In
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* BOOKINGS MANAGEMENT */}
          {tab === 'bookings' && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'pending', label: 'Pending' },
                    { id: 'confirmed', label: 'Confirmed' },
                    { id: 'checked_in', label: 'Checked-In' },
                    { id: 'checked_out', label: 'Checked-Out' },
                    { id: 'rejected', label: 'Rejected' },
                    { id: 'cancelled', label: 'Cancelled' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                        statusFilter === f.id
                          ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                          : 'bg-[var(--surface-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.6} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Name, phone, reference..."
                      className="pl-9 pr-3.5 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs w-56"
                    />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'created_at' | 'check_in')}
                    className="px-3.5 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs"
                  >
                    <option value="created_at">Sort: Booking Date</option>
                    <option value="check_in">Sort: Check-In Date</option>
                  </select>
                </div>
              </div>

              <div className="rounded-3xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[1040px]">
                  <thead className="bg-[var(--surface-subtle)] text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)] border-b border-[var(--border-hairline)]">
                    <tr>
                      <th className="py-3.5 px-4">Reference</th>
                      <th className="py-3.5 px-4">Guest</th>
                      <th className="py-3.5 px-4">Room & Qty</th>
                      <th className="py-3.5 px-4">Check-In</th>
                      <th className="py-3.5 px-4">Check-Out</th>
                      <th className="py-3.5 px-4">Guests</th>
                      <th className="py-3.5 px-4">Total</th>
                      <th className="py-3.5 px-4">Submitted</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {bookings.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-sm text-[var(--text-muted)]">
                          No reservations match the current filter.
                        </td>
                      </tr>
                    ) : (
                      bookings.map((b) => (
                        <tr
                          key={b.id}
                          className="hover:bg-[var(--surface-subtle)]/40 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-mono text-[var(--accent-gold-strong)] whitespace-nowrap">
                            {b.referenceCode}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-[var(--text-primary)]">{b.guestName}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">{b.guestPhone}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">{b.guestEmail}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium">{b.roomName}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">{b.roomCount} room(s)</p>
                            {b.specialRequests && (
                              <p className="text-[10px] text-[#8A6118] truncate max-w-[180px]" title={b.specialRequests}>
                                Note: {b.specialRequests}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                            {formatDateDisplay(b.checkIn)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                            {formatDateDisplay(b.checkOut)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                            {b.adults}A{b.children > 0 ? ` ${b.children}C` : ''}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-semibold tabular-nums">
                            ${b.totalAmountUsd.toFixed(0)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-[var(--text-muted)] tabular-nums">
                            {new Date(b.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <StatusBadge status={b.status} />
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedReservationId(b.id)}
                              className="px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] text-[11px] font-medium hover:bg-[var(--surface-subtle)] cursor-pointer"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CHECK-IN / CHECK-OUT DESK */}
          {tab === 'desk' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="rounded-3xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center gap-2">
                  <LogIn className="w-4 h-4 text-[#264B6E]" strokeWidth={1.6} />
                  <h2 className="font-serif text-2xl">Expected Arrivals Today</h2>
                </div>
                {expectedArrivals.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[var(--text-muted)]">
                    No confirmed check-ins scheduled for {todayIso}.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {expectedArrivals.map((res) => (
                      <div key={res.id} className="p-5 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-mono text-xs text-[var(--accent-gold-strong)]">{res.referenceCode}</p>
                          <p className="font-medium text-sm mt-0.5">{res.guestName}</p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {res.roomName} × {res.roomCount} · {res.guestPhone}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleQuickCheckIn(res.id)}
                            className="px-4 py-2 rounded-full bg-[#264B6E] text-white text-xs font-semibold cursor-pointer"
                          >
                            Check In
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedReservationId(res.id)}
                            className="px-3.5 py-2 rounded-full border border-[var(--border-strong)] text-xs cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-3xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center gap-2">
                  <LogOut className="w-4 h-4 text-[var(--text-primary)]" strokeWidth={1.6} />
                  <h2 className="font-serif text-2xl">Currently Staying Guests</h2>
                </div>
                {stayingNow.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[var(--text-muted)]">
                    No guests are currently checked in.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {stayingNow.map((res) => (
                      <div key={res.id} className="p-5 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-mono text-xs text-[var(--accent-gold-strong)]">{res.referenceCode}</p>
                          <p className="font-medium text-sm mt-0.5">{res.guestName}</p>
                          <p className="text-xs text-[var(--text-muted)] tabular-nums">
                            {res.roomName} × {res.roomCount} · Check-out: {formatDateDisplay(res.checkOut)}
                          </p>
                          {res.actualCheckInAt && (
                            <p className="text-[10px] text-[#264B6E] mt-0.5">
                              Checked in: {new Date(res.actualCheckInAt).toLocaleString()}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleQuickCheckOut(res.id)}
                            className="px-4 py-2 rounded-full bg-[#1D1916] text-white text-xs font-semibold cursor-pointer"
                          >
                            Check Out
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedReservationId(res.id)}
                            className="px-3.5 py-2 rounded-full border border-[var(--border-strong)] text-xs cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ROOM MANAGEMENT */}
          {tab === 'rooms' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="rounded-3xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-strong)]">
                        {room.categoryLabel}
                      </p>
                      <h3 className="font-serif text-2xl mt-0.5">{room.name}</h3>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase ${
                        room.operationalStatus === 'operational'
                          ? 'bg-[#E9F2EC] text-[#2F5D46]'
                          : room.operationalStatus === 'cleaning'
                            ? 'bg-[#F8F1E1] text-[#8A6118]'
                            : 'bg-[#F9F0F0] text-[#8B3A3A]'
                      }`}
                    >
                      {room.operationalStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)]">
                      <p className="text-[10px] text-[var(--text-muted)]">Total</p>
                      <p className="font-serif text-xl tabular-nums">{room.totalInventory}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)]">
                      <p className="text-[10px] text-[var(--text-muted)]">Occupied</p>
                      <p className="font-serif text-xl text-[#264B6E] tabular-nums">{room.occupiedNow}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)]">
                      <p className="text-[10px] text-[var(--text-muted)]">Maint.</p>
                      <p className="font-serif text-xl text-[#8B3A3A] tabular-nums">{room.maintenanceRooms}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)]">
                      <p className="text-[10px] text-[var(--text-muted)]">Available</p>
                      <p className="font-serif text-xl text-[#2F5D46] tabular-nums">{room.availableToday}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--border-hairline)]">
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)] mb-1">
                        Room Status
                      </label>
                      <select
                        value={room.operationalStatus}
                        onChange={(e) =>
                          handleRoomUpdate(room.id, {
                            operationalStatus: e.target.value as RoomOperationalStatus,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-transparent border border-[var(--border-strong)] text-xs"
                      >
                        <option value="operational">Operational</option>
                        <option value="cleaning">Cleaning</option>
                        <option value="maintenance">Maintenance (Closed)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)] mb-1">
                        Maintenance Units
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={room.totalInventory}
                        value={room.maintenanceRooms}
                        onChange={(e) =>
                          handleRoomUpdate(room.id, {
                            maintenanceRooms: Math.max(0, Math.min(room.totalInventory, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-transparent border border-[var(--border-strong)] text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  {room.upcomingReservations.length > 0 && (
                    <div className="pt-3 border-t border-[var(--border-hairline)] space-y-1.5">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                        Upcoming Reservations
                      </p>
                      {room.upcomingReservations.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => setSelectedReservationId(u.id)}
                          className="w-full flex items-center justify-between text-xs px-3 py-1.5 rounded-lg hover:bg-[var(--surface-subtle)] cursor-pointer text-left"
                        >
                          <span className="truncate">
                            <span className="font-mono text-[var(--accent-gold-strong)] mr-2">{u.referenceCode}</span>
                            {u.guestName} ({u.roomCount})
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)] tabular-nums shrink-0 ml-2">
                            {u.checkIn}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* NOTIFICATIONS */}
          {tab === 'notifications' && (
            <div className="space-y-6">
              {(upcomingArrivals.length > 0 || upcomingDepartures.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] p-5 space-y-2">
                    <p className="flex items-center gap-2 text-xs font-semibold text-[#264B6E]">
                      <CalendarClock className="w-4 h-4" strokeWidth={1.6} />
                      Upcoming Arrivals (Today & Tomorrow)
                    </p>
                    {upcomingArrivals.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">None scheduled.</p>
                    ) : (
                      upcomingArrivals.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setSelectedReservationId(a.id)}
                          className="w-full flex justify-between text-xs py-1 hover:underline cursor-pointer"
                        >
                          <span>{a.guestName} · {a.roomName} ({a.roomCount})</span>
                          <span className="tabular-nums text-[var(--text-muted)]">{a.date}</span>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] p-5 space-y-2">
                    <p className="flex items-center gap-2 text-xs font-semibold text-[#8A6118]">
                      <CalendarClock className="w-4 h-4" strokeWidth={1.6} />
                      Upcoming Departures (Today & Tomorrow)
                    </p>
                    {upcomingDepartures.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">None scheduled.</p>
                    ) : (
                      upcomingDepartures.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedReservationId(d.id)}
                          className="w-full flex justify-between text-xs py-1 hover:underline cursor-pointer"
                        >
                          <span>{d.guestName} · {d.roomName} ({d.roomCount})</span>
                          <span className="tabular-nums text-[var(--text-muted)]">{d.date}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    await markAllReceptionNotificationsRead();
                    refreshAll();
                  }}
                  className="text-xs underline underline-offset-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Mark all as read
                </button>
              </div>

              <div className="rounded-3xl overflow-hidden divide-y divide-[var(--border-hairline)] bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm">
                {notifications.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[var(--text-muted)]">
                    No reception notifications yet.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={async () => {
                        if (!n.isRead) {
                          await markReceptionNotificationRead(n.id);
                        }
                        if (n.reservationId) {
                          setSelectedReservationId(n.reservationId);
                        }
                        refreshAll();
                      }}
                      className={`p-5 flex items-start justify-between gap-4 cursor-pointer hover:bg-[var(--surface-subtle)]/50 ${
                        n.isRead ? 'opacity-70' : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#B08B4F]" />}
                          <p className="text-sm font-medium text-[var(--text-primary)]">{n.title}</p>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-1">{n.detail}</p>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0 tabular-nums">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* STAFF ACCESS (MANAGER ONLY) */}
          {tab === 'staff' && staff.role === 'manager' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleCreateStaff}
                className="lg:col-span-5 rounded-3xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm p-6 space-y-4 self-start"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent-gold)]" strokeWidth={1.6} />
                  <h2 className="font-serif text-2xl">Add Staff Member</h2>
                </div>
                <input
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                />
                <input
                  required
                  value={newStaffUser}
                  onChange={(e) => setNewStaffUser(e.target.value)}
                  placeholder="Username (e.g. desk.sara)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                />
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as 'receptionist' | 'manager')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                >
                  <option value="receptionist">Receptionist</option>
                  <option value="manager">Manager</option>
                </select>
                <input
                  required
                  type="password"
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                  placeholder="Initial password (min 6 characters)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-transparent border border-[var(--border-strong)] text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold cursor-pointer"
                >
                  Create Staff Account
                </button>
              </form>

              <div className="lg:col-span-7 rounded-3xl overflow-hidden divide-y divide-[var(--border-hairline)] bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-sm self-start">
                <div className="p-5 bg-[var(--surface-subtle)]/60">
                  <h2 className="font-serif text-2xl">Authorized Accounts</h2>
                </div>
                {staffList.length === 0 ? (
                  <p className="p-6 text-xs text-[var(--text-muted)]">
                    Active session authenticated via server environment configuration.
                  </p>
                ) : (
                  staffList.map((s) => (
                    <div key={s.id} className="p-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium text-sm">{s.displayName}</p>
                        <p className="text-xs font-mono text-[var(--text-muted)]">{s.username}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[var(--surface-subtle)] text-[10px] font-semibold uppercase tracking-[0.1em]">
                        {s.role}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      <BookingDetailModal
        reservationId={selectedReservationId}
        onClose={() => setSelectedReservationId(null)}
        onChanged={refreshAll}
      />
    </div>
  );
};
