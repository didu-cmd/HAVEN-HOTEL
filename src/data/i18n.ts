import { LanguageCode } from '../types/hotel';

export interface Translations {
  nav: {
    rooms: string;
    facilities: string;
    dining: string;
    explore: string;
    gallery: string;
    offers: string;
    about: string;
    contact: string;
    location: string;
    reviews: string;
    tour: string;
    guestPortal: string;
    receptionPortal: string;
    adminConsole: string;
    bookNow: string;
    search: string;
  };
  hero: {
    kickerSuffix: string;
    exploreRooms: string;
    exploreMore: string;
    virtualTour: string;
  };
  booking: {
    checkIn: string;
    checkOut: string;
    roomCategory: string;
    guests: string;
    adults: string;
    children: string;
    checkAvailability: string;
    bookThisRoom: string;
    promoPlaceholder: string;
    applyPromo: string;
    nightSingular: string;
    nightPlural: string;
  };
  sections: {
    welcomeKicker: string;
    roomsKicker: string;
    roomsTitle: string;
    viewAllRooms: string;
    offersKicker: string;
    offersTitle: string;
    facilitiesKicker: string;
    facilitiesTitle: string;
    tourKicker: string;
    tourTitle: string;
    reviewsKicker: string;
    reviewsTitle: string;
    locationKicker: string;
    ctaKicker: string;
    ctaTitle: string;
  };
  common: {
    perNightSample: string;
    viewDetails: string;
    compare: string;
    comparing: string;
    backToTop: string;
    whatsappHelp: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    nav: {
      rooms: 'Rooms',
      facilities: 'Facilities',
      dining: 'Dining',
      explore: 'Explore',
      gallery: 'Gallery',
      offers: 'Offers',
      about: 'About',
      contact: 'Contact',
      location: 'Location',
      reviews: 'Reviews',
      tour: 'Virtual Tour',
      guestPortal: 'Guest Portal',
      receptionPortal: 'Reception Portal',
      adminConsole: 'Operations Console',
      bookNow: 'Book Your Stay',
      search: 'Search',
    },
    hero: {
      kickerSuffix: 'Addis Ababa, Ethiopia',
      exploreRooms: 'Explore Rooms & Suites',
      exploreMore: 'Explore',
      virtualTour: 'Virtual Tour',
    },
    booking: {
      checkIn: 'Check-In',
      checkOut: 'Check-Out',
      roomCategory: 'Room Category',
      guests: 'Guests',
      adults: 'Adults',
      children: 'Children',
      checkAvailability: 'Check Availability',
      bookThisRoom: 'Book This Room',
      promoPlaceholder: 'Promo code (e.g. DIRECT15)',
      applyPromo: 'Apply',
      nightSingular: 'night',
      nightPlural: 'nights',
    },
    sections: {
      welcomeKicker: 'Welcome to Haven Hotel',
      roomsKicker: 'Rooms & Suites',
      roomsTitle: 'Restful spaces shaped by light and restraint.',
      viewAllRooms: 'View All Categories',
      offersKicker: 'Direct Booking Offers',
      offersTitle: 'Seasonal rates & direct-stay savings.',
      facilitiesKicker: 'Facilities & Dining',
      facilitiesTitle: 'Everyday comforts handled with quiet care.',
      tourKicker: 'Interactive Preview',
      tourTitle: 'Walk through Haven Hotel.',
      reviewsKicker: 'Guest Impressions',
      reviewsTitle: 'Notes from our guests.',
      locationKicker: 'Location',
      ctaKicker: 'Direct Reservations',
      ctaTitle: 'Reserve your stay directly with Haven Hotel.',
    },
    common: {
      perNightSample: '/ night · sample',
      viewDetails: 'View Details',
      compare: 'Compare',
      comparing: 'Added',
      backToTop: 'Back to top',
      whatsappHelp: 'WhatsApp',
    },
  },
  am: {
    nav: {
      rooms: 'ክፍሎች',
      facilities: 'አገልግሎቶች',
      dining: 'ምግብ',
      explore: 'አካባቢ',
      gallery: 'ጋለሪ',
      offers: 'ልዩ ቅናሾች',
      about: 'ስለ እኛ',
      contact: 'ያግኙን',
      location: 'አድራሻ',
      reviews: 'አስተያየቶች',
      tour: 'ምናባዊ ጉብኝት',
      guestPortal: 'የእንግዳ ገጽ',
      receptionPortal: 'የሪሴፕሽን ገጽ',
      adminConsole: 'አስተዳደር ፓኔል',
      bookNow: 'አሁን ይያዙ',
      search: 'ፈልግ',
    },
    hero: {
      kickerSuffix: 'አዲስ አበባ፣ ኢትዮጵያ',
      exploreRooms: 'ክፍሎችን ይመልከቱ',
      exploreMore: 'ያስሱ',
      virtualTour: 'ምናባዊ ጉብኝት',
    },
    booking: {
      checkIn: 'መግቢያ ቀን',
      checkOut: 'መውጫ ቀን',
      roomCategory: 'የክፍል አይነት',
      guests: 'እንግዶች',
      adults: 'አዋቂዎች',
      children: 'ልጆች',
      checkAvailability: 'ክፍት ክፍል ይፈትሹ',
      bookThisRoom: 'ይህን ክፍል ይያዙ',
      promoPlaceholder: 'የቅናሽ ኮድ (ምሳሌ: DIRECT15)',
      applyPromo: 'ተግብር',
      nightSingular: 'ሌሊት',
      nightPlural: 'ሌሊቶች',
    },
    sections: {
      welcomeKicker: 'እንኳን ወደ ሄቨን ሆቴል በደህና መጡ',
      roomsKicker: 'ክፍሎች እና ስዊቶች',
      roomsTitle: 'በብርሃን እና በሰላም የተቀረጹ ምቹ ማረፊያዎች።',
      viewAllRooms: 'ሁሉንም ክፍሎች ይመልከቱ',
      offersKicker: 'የቀጥታ ምዝገባ ቅናሾች',
      offersTitle: 'ልዩ ቅናሾች እና የቆይታ አማራጮች።',
      facilitiesKicker: 'ምግብ እና አገልግሎቶች',
      facilitiesTitle: 'ለእርስዎ ምቾት በጥንቃቄ የተዘጋጁ አገልግሎቶች።',
      tourKicker: 'ምናባዊ እይታ',
      tourTitle: 'ሄቨን ሆቴልን በምስል ይጎብኙ።',
      reviewsKicker: 'የእንግዶች አስተያየት',
      reviewsTitle: 'እንግዶቻችን ያሉት።',
      locationKicker: 'አድራሻችን',
      ctaKicker: 'ቀጥታ ምዝገባ',
      ctaTitle: 'ቆይታዎን በቀጥታ በሄቨን ሆቴል ይያዙ።',
    },
    common: {
      perNightSample: '/ ሌሊት · ናሙና',
      viewDetails: 'ዝርዝር ይመልከቱ',
      compare: 'አወዳድር',
      comparing: 'ታክሏል',
      backToTop: 'ወደ ላይ ተመለስ',
      whatsappHelp: 'ዋትስአፕ',
    },
  },
};
