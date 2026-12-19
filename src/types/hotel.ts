export type PageRoute =
  | 'home'
  | 'rooms'
  | 'room-detail'
  | 'facilities'
  | 'gallery'
  | 'offers'
  | 'tour'
  | 'about'
  | 'location'
  | 'reviews'
  | 'contact'
  | 'guest'
  | 'reception'
  | 'admin'
  | 'not-found';

export type LanguageCode = 'en' | 'am';
export type CurrencyCode = 'USD' | 'ETB';
export type ThemeMode = 'light' | 'dark';

export type AdminRole = 'manager' | 'front_desk' | 'content_editor';

export type ReservationStatus =
  | 'pending_review'
  | 'confirmed'
  | 'checked_in'
  | 'checked_out'
  | 'cancelled';

export interface RoomCategory {
  id: string;
  slug: string;
  name: string;
  categoryLabel: string;
  shortDescription: string;
  fullDescription: string;
  nightlyRateUsd: number;
  isSampleRate: boolean;
  maxAdults: number;
  maxChildren: number;
  maxOccupancy: number;
  bedConfiguration: string;
  sizeSqm: string;
  isSizePlaceholder: boolean;
  totalInventory: number;
  availableOverride: boolean;
  imageUrl: string;
  imagePosition?: string;
  imageAlt: string;
  galleryImages?: { url: string; position?: string; caption: string }[];
  isPlaceholderImage: boolean;
  amenities: string[];
  featuredOnHome: boolean;
  seasonalNote?: string;
}

export interface Reservation {
  id: string;
  referenceCode: string;
  roomId: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  roomCount: number;
  nightlyRateUsd: number;
  subtotalUsd: number;
  discountUsd: number;
  promoCode?: string;
  totalAmountUsd: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  sendReminders: boolean;
  paymentMethodPreview?: 'pay_at_hotel' | 'telebirr_preview' | 'card_preview';
  status: ReservationStatus;
  cancellationRequested?: boolean;
  modificationNote?: string;
  createdAt: string;
  source: 'direct_web_preview' | 'whatsapp_inquiry' | 'front_desk';
}

export interface PromoCode {
  id: string;
  code: string;
  label: string;
  description: string;
  discountPercent: number;
  minNights: number;
  active: boolean;
  expiresAt: string;
  isPlaceholder: boolean;
}

export interface SpecialOffer {
  id: string;
  title: string;
  kicker: string;
  description: string;
  promoCode: string;
  roomId?: string;
  imageUrl: string;
  imagePosition?: string;
  validNote: string;
  isPlaceholder: boolean;
}

export interface VirtualTourStop {
  id: string;
  title: string;
  areaLabel: string;
  description: string;
  imageUrl: string;
  imagePosition?: string;
  hotspots: {
    id: string;
    xPercent: number;
    yPercent: number;
    label: string;
    targetStopId: string;
  }[];
}

export interface FacilityItem {
  id: string;
  name: string;
  category: 'Dining & Lounge' | 'Guest Services' | 'Property Essentials';
  description: string;
  hours: string;
  status: 'listed' | 'pending_confirmation';
  imageUrl?: string;
  imageAlt?: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category:
    | 'Rooms & Suites'
    | 'Bathrooms'
    | 'Dining & Lounge'
    | 'Architecture'
    | 'Details';
  imageUrl: string;
  imagePosition?: string;
  caption: string;
  isPlaceholder: boolean;
}

export interface GuestReview {
  id: string;
  guestName: string;
  guestOrigin: string;
  stayLabel: string;
  rating: number;
  quote: string;
  published: boolean;
  isPlaceholder: boolean;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
  status: 'new' | 'responded';
}

export interface GuestUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  preferences: string;
  joinedAt: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
  kind: 'booking' | 'inquiry' | 'review' | 'system';
}

export interface HotelProfile {
  name: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  introHeading: string;
  introBody: string;
  philosophyBody: string;
  address: string;
  district: string;
  city: string;
  country: string;
  phoneDisplay: string;
  phoneRaw: string;
  whatsappNumber: string;
  emailPlaceholder: string;
  checkInTime: string;
  checkOutTime: string;
  etbPerUsdRate: number;
  analyticsMeasurementId: string;
  socialLinks: {
    instagram: string;
    facebook: string;
    tripadvisor: string;
  };
}

export interface BookingDraft {
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  roomId: string;
  roomCount: number;
  promoCode: string;
}

export interface CookiePreferences {
  decided: boolean;
  essential: true;
  analytics: boolean;
  marketing: boolean;
}
