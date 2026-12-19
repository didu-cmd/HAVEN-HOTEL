import React, { createContext, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS, Translations } from '../data/i18n';
import {
  INITIAL_FACILITIES,
  INITIAL_GALLERY,
  INITIAL_HOTEL_PROFILE,
  INITIAL_INQUIRIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_OFFERS,
  INITIAL_PROMO_CODES,
  INITIAL_RESERVATIONS,
  INITIAL_REVIEWS,
  INITIAL_ROOMS,
  INITIAL_TOUR_STOPS,
} from '../data/seedData';
import {
  AdminNotification,
  AdminRole,
  BookingDraft,
  ContactInquiry,
  CookiePreferences,
  CurrencyCode,
  FacilityItem,
  GalleryItem,
  GuestReview,
  GuestUser,
  HotelProfile,
  LanguageCode,
  PageRoute,
  PromoCode,
  Reservation,
  ReservationStatus,
  RoomCategory,
  SpecialOffer,
  ThemeMode,
  VirtualTourStop,
} from '../types/hotel';
import { addDaysIso, getTodayIso } from '../utils/booking';
import { formatMoney } from '../utils/currency';

const STORAGE_KEY = 'haven_hotel_stage1_state_v3';

interface PersistedState {
  hotelProfile: HotelProfile;
  rooms: RoomCategory[];
  facilities: FacilityItem[];
  gallery: GalleryItem[];
  reviews: GuestReview[];
  reservations: Reservation[];
  inquiries: ContactInquiry[];
  promoCodes: PromoCode[];
  offers: SpecialOffer[];
  notifications: AdminNotification[];
  guestUser: GuestUser | null;
  language: LanguageCode;
  currency: CurrencyCode;
  theme: ThemeMode;
  cookiePreferences: CookiePreferences;
}

interface HotelContextValue {
  route: PageRoute;
  selectedRoomSlug: string | null;
  routeLoading: boolean;
  navigate: (next: PageRoute, opts?: { roomSlug?: string }) => void;
  // Preferences
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: Translations;
  currency: CurrencyCode;
  setCurrency: (curr: CurrencyCode) => void;
  formatPrice: (amountUsd: number) => string;
  theme: ThemeMode;
  toggleTheme: () => void;
  cookiePreferences: CookiePreferences;
  saveCookiePreferences: (prefs: Omit<CookiePreferences, 'decided' | 'essential'>) => void;
  // Hotel data
  hotelProfile: HotelProfile;
  updateHotelProfile: (patch: Partial<HotelProfile>) => void;
  rooms: RoomCategory[];
  addRoom: (room: RoomCategory) => void;
  updateRoom: (id: string, patch: Partial<RoomCategory>) => void;
  deleteRoom: (id: string) => void;
  facilities: FacilityItem[];
  updateFacility: (id: string, patch: Partial<FacilityItem>) => void;
  gallery: GalleryItem[];
  addGalleryItem: (item: GalleryItem) => void;
  deleteGalleryItem: (id: string) => void;
  reviews: GuestReview[];
  addReview: (review: Omit<GuestReview, 'id' | 'createdAt'>) => void;
  updateReview: (id: string, patch: Partial<GuestReview>) => void;
  deleteReview: (id: string) => void;
  promoCodes: PromoCode[];
  addPromoCode: (promo: Omit<PromoCode, 'id'>) => void;
  togglePromoCode: (id: string) => void;
  deletePromoCode: (id: string) => void;
  offers: SpecialOffer[];
  tourStops: VirtualTourStop[];
  // Reservations & requests
  reservations: Reservation[];
  createReservation: (
    payload: Omit<Reservation, 'id' | 'createdAt' | 'status'>,
  ) => Reservation;
  updateReservationStatus: (id: string, status: ReservationStatus) => void;
  requestReservationCancellation: (id: string, reason?: string) => void;
  requestReservationModification: (id: string, note: string) => void;
  // Inquiries
  inquiries: ContactInquiry[];
  addInquiry: (
    payload: Omit<ContactInquiry, 'id' | 'createdAt' | 'status'>,
  ) => ContactInquiry;
  markInquiryResponded: (id: string) => void;
  // Notifications & RBAC preview
  notifications: AdminNotification[];
  markAllNotificationsRead: () => void;
  adminRole: AdminRole;
  setAdminRole: (role: AdminRole) => void;
  // Guest account preview
  guestUser: GuestUser | null;
  loginGuest: (email: string, fullName?: string, phone?: string) => void;
  logoutGuest: () => void;
  updateGuestProfile: (patch: Partial<GuestUser>) => void;
  // Booking modal & search & comparison
  bookingDraft: BookingDraft;
  updateBookingDraft: (patch: Partial<BookingDraft>) => void;
  bookingModalOpen: boolean;
  openBookingModal: (override?: Partial<BookingDraft>) => void;
  closeBookingModal: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  compareRoomIds: string[];
  toggleCompareRoom: (roomId: string) => void;
  clearCompareRooms: () => void;
  compareOpen: boolean;
  setCompareOpen: (open: boolean) => void;
  resetDemoData: () => void;
}

const HotelContext = createContext<HotelContextValue | null>(null);

const VALID_ROUTES: PageRoute[] = [
  'home',
  'rooms',
  'room-detail',
  'facilities',
  'gallery',
  'offers',
  'tour',
  'about',
  'location',
  'reviews',
  'contact',
  'guest',
  'reception',
  'admin',
  'not-found',
];

function getDefaultState(): PersistedState {
  return {
    hotelProfile: INITIAL_HOTEL_PROFILE,
    rooms: INITIAL_ROOMS,
    facilities: INITIAL_FACILITIES,
    gallery: INITIAL_GALLERY,
    reviews: INITIAL_REVIEWS,
    reservations: INITIAL_RESERVATIONS,
    inquiries: INITIAL_INQUIRIES,
    promoCodes: INITIAL_PROMO_CODES,
    offers: INITIAL_OFFERS,
    notifications: INITIAL_NOTIFICATIONS,
    guestUser: null,
    language: 'en',
    currency: 'USD',
    theme: 'light',
    cookiePreferences: {
      decided: false,
      essential: true,
      analytics: false,
      marketing: false,
    },
  };
}

function loadInitialState(): PersistedState {
  const defaults = getDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...defaults,
      ...parsed,
      hotelProfile: parsed.hotelProfile
        ? { ...defaults.hotelProfile, ...parsed.hotelProfile }
        : defaults.hotelProfile,
      rooms: Array.isArray(parsed.rooms) && parsed.rooms.length > 0 ? parsed.rooms : defaults.rooms,
      promoCodes:
        Array.isArray(parsed.promoCodes) && parsed.promoCodes.length > 0
          ? parsed.promoCodes
          : defaults.promoCodes,
      offers:
        Array.isArray(parsed.offers) && parsed.offers.length > 0
          ? parsed.offers
          : defaults.offers,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : defaults.notifications,
      cookiePreferences: parsed.cookiePreferences
        ? { ...defaults.cookiePreferences, ...parsed.cookiePreferences, essential: true }
        : defaults.cookiePreferences,
    };
  } catch {
    return defaults;
  }
}

function parseHashRoute(): { route: PageRoute; roomSlug: string | null } {
  const pathname = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (pathname === '/reception') {
    return { route: 'reception', roomSlug: null };
  }
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { route: 'home', roomSlug: null };
  if (raw.startsWith('rooms/')) {
    return { route: 'room-detail', roomSlug: raw.replace('rooms/', '') };
  }
  if (VALID_ROUTES.includes(raw as PageRoute)) {
    return { route: raw as PageRoute, roomSlug: null };
  }
  return { route: 'not-found', roomSlug: null };
}

export const HotelProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const initialHash = parseHashRoute();
  const [route, setRoute] = useState<PageRoute>(initialHash.route);
  const [selectedRoomSlug, setSelectedRoomSlug] = useState<string | null>(
    initialHash.roomSlug,
  );
  const [routeLoading, setRouteLoading] = useState(false);

  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [adminRole, setAdminRole] = useState<AdminRole>('manager');
  const [searchOpen, setSearchOpen] = useState(false);
  const [compareRoomIds, setCompareRoomIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const today = getTodayIso();
  const [bookingDraft, setBookingDraft] = useState<BookingDraft>({
    checkIn: addDaysIso(today, 1),
    checkOut: addDaysIso(today, 3),
    adults: 2,
    children: 0,
    roomId: INITIAL_ROOMS[3].id,
    roomCount: 1,
    promoCode: '',
  });
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  // Sync dark mode class onto <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = state.language === 'am' ? 'am' : 'en';
  }, [state.theme, state.language]);

  // Persist local preview state
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota or private-mode restrictions
    }
  }, [state]);

  // Listen to hash changes & Cmd/Ctrl+K smart search
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      setSelectedRoomSlug(parsed.roomSlug);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('popstate', onHashChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('popstate', onHashChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const navigate = (next: PageRoute, opts?: { roomSlug?: string }) => {
    setRouteLoading(true);
    setRoute(next);
    setSelectedRoomSlug(opts?.roomSlug || null);
    if (next === 'reception') {
      window.history.pushState({}, '', '/reception');
    } else {
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
      }
      if (next === 'home') {
        window.location.hash = '';
      } else if (next === 'room-detail' && opts?.roomSlug) {
        window.location.hash = `#/rooms/${opts.roomSlug}`;
      } else {
        window.location.hash = `#/${next}`;
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setRouteLoading(false), 180);
  };

  const setLanguage = (language: LanguageCode) =>
    setState((prev) => ({ ...prev, language }));

  const setCurrency = (currency: CurrencyCode) =>
    setState((prev) => ({ ...prev, currency }));

  const toggleTheme = () =>
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));

  const saveCookiePreferences = (
    prefs: Omit<CookiePreferences, 'decided' | 'essential'>,
  ) => {
    setState((prev) => ({
      ...prev,
      cookiePreferences: {
        decided: true,
        essential: true,
        analytics: prefs.analytics,
        marketing: prefs.marketing,
      },
    }));
  };

  const formatPrice = (amountUsd: number) =>
    formatMoney(amountUsd, state.currency, state.hotelProfile.etbPerUsdRate);

  const pushNotification = (
    title: string,
    detail: string,
    kind: AdminNotification['kind'],
  ) => {
    const entry: AdminNotification = {
      id: `notif-${Date.now()}`,
      title,
      detail,
      timestamp: getTodayIso(),
      read: false,
      kind,
    };
    setState((prev) => ({
      ...prev,
      notifications: [entry, ...prev.notifications].slice(0, 20),
    }));
  };

  const updateHotelProfile = (patch: Partial<HotelProfile>) => {
    setState((prev) => ({
      ...prev,
      hotelProfile: {
        ...prev.hotelProfile,
        ...patch,
        socialLinks: patch.socialLinks
          ? { ...prev.hotelProfile.socialLinks, ...patch.socialLinks }
          : prev.hotelProfile.socialLinks,
      },
    }));
  };

  const addRoom = (room: RoomCategory) =>
    setState((prev) => ({ ...prev, rooms: [...prev.rooms, room] }));

  const updateRoom = (id: string, patch: Partial<RoomCategory>) =>
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));

  const deleteRoom = (id: string) =>
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== id),
    }));

  const updateFacility = (id: string, patch: Partial<FacilityItem>) =>
    setState((prev) => ({
      ...prev,
      facilities: prev.facilities.map((f) =>
        f.id === id ? { ...f, ...patch } : f,
      ),
    }));

  const addGalleryItem = (item: GalleryItem) =>
    setState((prev) => ({ ...prev, gallery: [item, ...prev.gallery] }));

  const deleteGalleryItem = (id: string) =>
    setState((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((g) => g.id !== id),
    }));

  const addReview = (review: Omit<GuestReview, 'id' | 'createdAt'>) => {
    const entry: GuestReview = {
      ...review,
      id: `rev-${Date.now()}`,
      createdAt: getTodayIso(),
    };
    setState((prev) => ({ ...prev, reviews: [entry, ...prev.reviews] }));
    pushNotification(
      'New guest review submitted',
      `${entry.guestName} · ${entry.rating}/5 rating`,
      'review',
    );
  };

  const updateReview = (id: string, patch: Partial<GuestReview>) =>
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((rev) =>
        rev.id === id ? { ...rev, ...patch } : rev,
      ),
    }));

  const deleteReview = (id: string) =>
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((rev) => rev.id !== id),
    }));

  const addPromoCode = (promo: Omit<PromoCode, 'id'>) =>
    setState((prev) => ({
      ...prev,
      promoCodes: [
        { ...promo, id: `promo-${Date.now()}`, code: promo.code.toUpperCase() },
        ...prev.promoCodes,
      ],
    }));

  const togglePromoCode = (id: string) =>
    setState((prev) => ({
      ...prev,
      promoCodes: prev.promoCodes.map((p) =>
        p.id === id ? { ...p, active: !p.active } : p,
      ),
    }));

  const deletePromoCode = (id: string) =>
    setState((prev) => ({
      ...prev,
      promoCodes: prev.promoCodes.filter((p) => p.id !== id),
    }));

  const createReservation = (
    payload: Omit<Reservation, 'id' | 'createdAt' | 'status'>,
  ): Reservation => {
    const created: Reservation = {
      ...payload,
      id: `res-${Date.now()}`,
      status: 'pending_review',
      createdAt: getTodayIso(),
    };
    setState((prev) => ({
      ...prev,
      reservations: [created, ...prev.reservations],
    }));
    pushNotification(
      'New reservation request',
      `${created.referenceCode} · ${created.roomName} (${created.guestName})`,
      'booking',
    );
    return created;
  };

  const updateReservationStatus = (id: string, status: ReservationStatus) =>
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.map((res) =>
        res.id === id ? { ...res, status } : res,
      ),
    }));

  const requestReservationCancellation = (id: string, reason?: string) => {
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.map((res) =>
        res.id === id
          ? {
              ...res,
              cancellationRequested: true,
              modificationNote: reason || 'Guest requested cancellation review.',
            }
          : res,
      ),
    }));
    pushNotification(
      'Cancellation request submitted',
      `Reservation requires front-desk confirmation.`,
      'booking',
    );
  };

  const requestReservationModification = (id: string, note: string) => {
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.map((res) =>
        res.id === id ? { ...res, modificationNote: note } : res,
      ),
    }));
    pushNotification(
      'Modification request received',
      note,
      'booking',
    );
  };

  const addInquiry = (
    payload: Omit<ContactInquiry, 'id' | 'createdAt' | 'status'>,
  ): ContactInquiry => {
    const created: ContactInquiry = {
      ...payload,
      id: `inq-${Date.now()}`,
      createdAt: getTodayIso(),
      status: 'new',
    };
    setState((prev) => ({
      ...prev,
      inquiries: [created, ...prev.inquiries],
    }));
    pushNotification(
      'New contact inquiry',
      `${created.name} · ${created.subject}`,
      'inquiry',
    );
    return created;
  };

  const markInquiryResponded = (id: string) =>
    setState((prev) => ({
      ...prev,
      inquiries: prev.inquiries.map((inq) =>
        inq.id === id ? { ...inq, status: 'responded' } : inq,
      ),
    }));

  const markAllNotificationsRead = () =>
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));

  const loginGuest = (email: string, fullName?: string, phone?: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const user: GuestUser = {
      id: `guest-${Date.now()}`,
      fullName: fullName?.trim() || cleanEmail.split('@')[0],
      email: cleanEmail,
      phone: phone?.trim() || '',
      preferences: 'Quiet floor preferred',
      joinedAt: getTodayIso(),
    };
    setState((prev) => ({ ...prev, guestUser: user }));
  };

  const logoutGuest = () =>
    setState((prev) => ({ ...prev, guestUser: null }));

  const updateGuestProfile = (patch: Partial<GuestUser>) =>
    setState((prev) => ({
      ...prev,
      guestUser: prev.guestUser ? { ...prev.guestUser, ...patch } : null,
    }));

  const updateBookingDraft = (patch: Partial<BookingDraft>) =>
    setBookingDraft((prev) => ({ ...prev, ...patch }));

  const openBookingModal = (override?: Partial<BookingDraft>) => {
    if (override) {
      setBookingDraft((prev) => ({ ...prev, ...override }));
    }
    setBookingModalOpen(true);
  };

  const closeBookingModal = () => setBookingModalOpen(false);

  const toggleCompareRoom = (roomId: string) => {
    setCompareRoomIds((prev) => {
      if (prev.includes(roomId)) {
        return prev.filter((id) => id !== roomId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), roomId];
      }
      return [...prev, roomId];
    });
  };

  const clearCompareRooms = () => setCompareRoomIds([]);

  const resetDemoData = () => {
    setState(getDefaultState());
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
  };

  return (
    <HotelContext.Provider
      value={{
        route,
        selectedRoomSlug,
        routeLoading,
        navigate,
        language: state.language,
        setLanguage,
        t: TRANSLATIONS[state.language],
        currency: state.currency,
        setCurrency,
        formatPrice,
        theme: state.theme,
        toggleTheme,
        cookiePreferences: state.cookiePreferences,
        saveCookiePreferences,
        hotelProfile: state.hotelProfile,
        updateHotelProfile,
        rooms: state.rooms,
        addRoom,
        updateRoom,
        deleteRoom,
        facilities: state.facilities,
        updateFacility,
        gallery: state.gallery,
        addGalleryItem,
        deleteGalleryItem,
        reviews: state.reviews,
        addReview,
        updateReview,
        deleteReview,
        promoCodes: state.promoCodes,
        addPromoCode,
        togglePromoCode,
        deletePromoCode,
        offers: state.offers,
        tourStops: INITIAL_TOUR_STOPS,
        reservations: state.reservations,
        createReservation,
        updateReservationStatus,
        requestReservationCancellation,
        requestReservationModification,
        inquiries: state.inquiries,
        addInquiry,
        markInquiryResponded,
        notifications: state.notifications,
        markAllNotificationsRead,
        adminRole,
        setAdminRole,
        guestUser: state.guestUser,
        loginGuest,
        logoutGuest,
        updateGuestProfile,
        bookingDraft,
        updateBookingDraft,
        bookingModalOpen,
        openBookingModal,
        closeBookingModal,
        searchOpen,
        setSearchOpen,
        compareRoomIds,
        toggleCompareRoom,
        clearCompareRooms,
        compareOpen,
        setCompareOpen,
        resetDemoData,
      }}
    >
      {children}
    </HotelContext.Provider>
  );
};

export function useHotel(): HotelContextValue {
  const ctx = useContext(HotelContext);
  if (!ctx) {
    throw new Error('useHotel must be used inside HotelProvider');
  }
  return ctx;
}
