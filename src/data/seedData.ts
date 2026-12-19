import {
  AdminNotification,
  ContactInquiry,
  FacilityItem,
  GalleryItem,
  GuestReview,
  GuestUser,
  HotelProfile,
  PromoCode,
  Reservation,
  RoomCategory,
  SpecialOffer,
  VirtualTourStop,
} from '../types/hotel';

export const HOTEL_MEDIA = {
  heroArchitecture: '/src/assets/images/hero_haven_architecture_1797685889119.jpg',
  heroLobby: '/src/assets/images/hero_haven_lobby_1797684914762.jpg',
  roomSingle: '/src/assets/images/room_standard_single_1797684914125.jpg',
  roomStandardDoubleNew: '/src/assets/images/room_standard_double_new_1797685888424.jpg',
  roomDouble: '/src/assets/images/room_double_deluxe_1797684915047.jpg',
  roomTwin: '/src/assets/images/room_twin_haven_1797684916851.jpg',
  roomSuite: '/src/assets/images/room_executive_suite_1797684916998.jpg',
  roomFamilySuiteNew: '/src/assets/images/room_family_suite_new_1797685889552.jpg',
  diningLounge: '/src/assets/images/dining_haven_restaurant_1797684916768.jpg',
  diningCulinary: '/src/assets/images/dining_culinary_table_1797685891255.jpg',
} as const;

export const INITIAL_HOTEL_PROFILE: HotelProfile = {
  name: 'Haven Hotel',
  tagline: 'Contemporary hospitality in the heart of Lideta, Addis Ababa.',
  heroTitle: 'A calm address in Addis Ababa.',
  heroSubtitle:
    'Thoughtfully appointed rooms, unhurried dining, and attentive personal hospitality in Geja Sefer, Lideta.',
  introHeading: 'Restraint, warmth, and an unhurried pace of stay.',
  introBody:
    'Haven Hotel welcomes business and leisure travelers to a composed residential sanctuary in Geja Sefer, Lideta. Designed around natural light, tailored rooms, and straightforward personal service, every stay begins with quiet comfort and direct hospitality.',
  philosophyBody:
    'We believe good hospitality does not need noise or excess. It rests on clean rooms kept with care, honest communication before you arrive, a welcoming table at any hour, and a location connected to daily life in Addis Ababa.',
  address: 'Geja Sefer, Lideta',
  district: 'Lideta Sub-City',
  city: 'Addis Ababa',
  country: 'Ethiopia',
  phoneDisplay: '+251 91 304 7867',
  phoneRaw: '+251913047867',
  whatsappNumber: '251913047867',
  emailPlaceholder: 'reservations@havenhoteladdis.example',
  checkInTime: '14:00 (placeholder — confirm with front desk)',
  checkOutTime: '12:00 (placeholder — confirm with front desk)',
  etbPerUsdRate: 128,
  analyticsMeasurementId: '',
  socialLinks: {
    instagram: 'https://instagram.com/',
    facebook: 'https://facebook.com/',
    tripadvisor: 'https://tripadvisor.com/',
  },
};

export const INITIAL_ROOMS: RoomCategory[] = [
  {
    id: 'room-standard-single',
    slug: 'standard-single-room',
    name: 'Standard Single Room',
    categoryLabel: 'Individual Stay',
    shortDescription:
      'A serene, uncluttered room tailored for solo travelers seeking quiet rest and practical comfort.',
    fullDescription:
      'Designed around restful sleep and calm mornings, the Standard Single Room pairs crisp bedding, soft reading light, and a compact workspace with an en-suite bathroom. Exact room dimensions and final amenity list will be confirmed prior to launch.',
    nightlyRateUsd: 35,
    isSampleRate: true,
    maxAdults: 1,
    maxChildren: 0,
    maxOccupancy: 1,
    bedConfiguration: '1 Single Bed',
    sizeSqm: '18 m² (est.)',
    isSizePlaceholder: true,
    totalInventory: 6,
    availableOverride: true,
    imageUrl: HOTEL_MEDIA.roomSingle,
    imagePosition: 'center',
    imageAlt:
      'Representative photograph of Haven Hotel Standard Single Room with ivory linens and walnut headboard',
    galleryImages: [
      { url: HOTEL_MEDIA.roomSingle, position: 'center', caption: 'Single bedroom view' },
      { url: HOTEL_MEDIA.roomDouble, position: '82% 55%', caption: 'En-suite stone vanity detail' },
      { url: HOTEL_MEDIA.heroLobby, position: 'center', caption: 'Arrival lobby lounge' },
    ],
    isPlaceholderImage: true,
    amenities: [
      'Private en-suite bathroom',
      'Daily housekeeping',
      'Workspace & reading lamp',
      'Complimentary Wi-Fi (pending)',
      '24-hour reception assistance',
    ],
    featuredOnHome: false,
  },
  {
    id: 'room-standard-double',
    slug: 'standard-double-room',
    name: 'Standard Double Room',
    categoryLabel: 'Classic Comfort',
    shortDescription:
      'Balanced warmth and generous daylight for solo guests or couples visiting Addis Ababa.',
    fullDescription:
      'The Standard Double Room offers an understated residential atmosphere with a comfortable double bed, tailored wood furnishings, and calm neutral tones. Final in-room specifications are marked as placeholders until verified by hotel management.',
    nightlyRateUsd: 50,
    isSampleRate: true,
    maxAdults: 2,
    maxChildren: 1,
    maxOccupancy: 2,
    bedConfiguration: '1 Double Bed',
    sizeSqm: '24 m² (est.)',
    isSizePlaceholder: true,
    totalInventory: 8,
    availableOverride: true,
    imageUrl: HOTEL_MEDIA.roomStandardDoubleNew,
    imagePosition: 'center',
    imageAlt:
      'Representative photograph of Haven Hotel Standard Double Room with ivory percale linens and walnut slatted headboard',
    galleryImages: [
      { url: HOTEL_MEDIA.roomStandardDoubleNew, position: 'center', caption: 'Standard double bedroom arrangement' },
      { url: HOTEL_MEDIA.roomDouble, position: '82% 55%', caption: 'Bathroom vanity detail' },
      { url: HOTEL_MEDIA.diningCulinary, position: 'center', caption: 'Morning coffee & dining' },
    ],
    isPlaceholderImage: true,
    amenities: [
      'Private en-suite bathroom',
      'Daily housekeeping',
      'Workspace & reading lamp',
      'Complimentary Wi-Fi (pending)',
      '24-hour reception assistance',
    ],
    featuredOnHome: true,
  },
  {
    id: 'room-twin',
    slug: 'twin-room',
    name: 'Twin Room',
    categoryLabel: 'Shared Accommodation',
    shortDescription:
      'Two neatly appointed single beds arranged for colleagues, friends, or traveling companions.',
    fullDescription:
      'Thoughtfully proportioned for two guests preferring separate beds, the Twin Room balances quiet personal space with soft woven textures, warm bedside lighting, and straightforward comfort throughout your stay.',
    nightlyRateUsd: 50,
    isSampleRate: true,
    maxAdults: 2,
    maxChildren: 1,
    maxOccupancy: 2,
    bedConfiguration: '2 Single Beds',
    sizeSqm: '26 m² (est.)',
    isSizePlaceholder: true,
    totalInventory: 6,
    availableOverride: true,
    imageUrl: HOTEL_MEDIA.roomTwin,
    imagePosition: 'center',
    imageAlt:
      'Representative photograph of Haven Hotel Twin Room with two matching ivory beds',
    galleryImages: [
      { url: HOTEL_MEDIA.roomTwin, position: 'center', caption: 'Twin single beds setup' },
      { url: HOTEL_MEDIA.heroLobby, position: 'center', caption: 'Main lobby lounge' },
      { url: HOTEL_MEDIA.diningLounge, position: 'center', caption: 'Restaurant dining room' },
    ],
    isPlaceholderImage: true,
    amenities: [
      'Two individual single beds',
      'Private en-suite bathroom',
      'Daily housekeeping',
      'Complimentary Wi-Fi (pending)',
      'Luggage & bedside storage',
    ],
    featuredOnHome: false,
  },
  {
    id: 'room-deluxe-double',
    slug: 'deluxe-double-room',
    name: 'Deluxe Double Room',
    categoryLabel: 'Elevated Space',
    shortDescription:
      'Added floor space, an inviting lounge corner, and refined natural finishes for longer stays.',
    fullDescription:
      'Created for guests who appreciate extra breathing room, the Deluxe Double Room layers a plush queen bed, generous window light, and a quiet writing desk with access to an en-suite stone-finished bathroom.',
    nightlyRateUsd: 65,
    isSampleRate: true,
    maxAdults: 2,
    maxChildren: 1,
    maxOccupancy: 3,
    bedConfiguration: '1 Queen Bed',
    sizeSqm: '30 m² (est.)',
    isSizePlaceholder: true,
    totalInventory: 5,
    availableOverride: true,
    imageUrl: HOTEL_MEDIA.roomDouble,
    imagePosition: 'right center',
    imageAlt:
      'Representative photograph of Haven Hotel Deluxe Double Room showing queen bed, desk, and en-suite doorway',
    galleryImages: [
      { url: HOTEL_MEDIA.roomDouble, position: 'right center', caption: 'Queen bedroom & writing desk' },
      { url: HOTEL_MEDIA.roomDouble, position: '82% 55%', caption: 'Limestone vanity & bath' },
      { url: HOTEL_MEDIA.heroLobby, position: '85% 75%', caption: 'Lobby lounge seating' },
    ],
    isPlaceholderImage: true,
    amenities: [
      'Expanded seating area',
      'Private en-suite bathroom',
      'Workspace & reading lamp',
      'Daily housekeeping',
      'Tea & water station (pending)',
      'Complimentary Wi-Fi (pending)',
    ],
    featuredOnHome: true,
  },
  {
    id: 'room-executive-suite',
    slug: 'executive-suite',
    name: 'Executive Suite',
    categoryLabel: 'Signature Suite',
    shortDescription:
      'Our most composed suite featuring a separate living lounge and spacious sleeping sanctuary.',
    fullDescription:
      'Well suited for executive stays and extended visits, the Executive Suite pairs a calm sitting area with a plush king bedroom beyond. Warm timber, soft drapery, and quiet architectural lines frame a restful retreat above the city.',
    nightlyRateUsd: 90,
    isSampleRate: true,
    maxAdults: 2,
    maxChildren: 2,
    maxOccupancy: 3,
    bedConfiguration: '1 King Bed & Lounge Area',
    sizeSqm: '46 m² (est.)',
    isSizePlaceholder: true,
    totalInventory: 3,
    availableOverride: true,
    imageUrl: HOTEL_MEDIA.roomSuite,
    imagePosition: 'center',
    imageAlt:
      'Representative photograph of Haven Hotel Executive Suite featuring living salon and king bed',
    galleryImages: [
      { url: HOTEL_MEDIA.roomSuite, position: 'center', caption: 'Open-plan living salon & bedroom' },
      { url: HOTEL_MEDIA.roomSuite, position: 'right center', caption: 'King bed sanctuary' },
      { url: HOTEL_MEDIA.diningLounge, position: 'center', caption: 'Bar & evening dining' },
    ],
    isPlaceholderImage: true,
    amenities: [
      'Separate living lounge',
      'Private en-suite bathroom',
      'Workspace & reading lamp',
      'Priority reception assistance',
      'Daily housekeeping',
      'Tea & water station (pending)',
      'Complimentary Wi-Fi (pending)',
    ],
    featuredOnHome: true,
  },
  {
    id: 'room-family',
    slug: 'family-room',
    name: 'Family Room',
    categoryLabel: 'Group & Family',
    shortDescription:
      'Generously scaled layout offering comfortable sleeping arrangements for families traveling together.',
    fullDescription:
      'Built around ease and togetherness, the Family Room provides expanded living space so parents and children can unwind comfortably after a day in Addis Ababa. Exact bed configuration and extra-bed availability are confirmed at inquiry.',
    nightlyRateUsd: 100,
    isSampleRate: true,
    maxAdults: 3,
    maxChildren: 2,
    maxOccupancy: 4,
    bedConfiguration: '1 Double Bed + 2 Single Beds (est.)',
    sizeSqm: '52 m² (est.)',
    isSizePlaceholder: true,
    totalInventory: 2,
    availableOverride: true,
    imageUrl: HOTEL_MEDIA.roomFamilySuiteNew,
    imagePosition: 'center',
    imageAlt:
      'Representative photograph of Haven Hotel Family Room with queen bed and adjacent twin alcove overlooking trees',
    galleryImages: [
      { url: HOTEL_MEDIA.roomFamilySuiteNew, position: 'center', caption: 'Family room queen & twin alcove' },
      { url: HOTEL_MEDIA.roomTwin, position: 'center', caption: 'Secondary twin sleeping setup' },
      { url: HOTEL_MEDIA.heroLobby, position: 'center', caption: 'Welcoming arrival hall' },
    ],
    isPlaceholderImage: true,
    amenities: [
      'Separate living lounge',
      'Expanded seating area',
      'Private en-suite bathroom',
      'Daily housekeeping',
      '24-hour reception assistance',
      'Complimentary Wi-Fi (pending)',
    ],
    featuredOnHome: false,
  },
];

export const INITIAL_PROMO_CODES: PromoCode[] = [
  {
    id: 'promo-direct15',
    code: 'DIRECT15',
    label: 'Direct Reservation Rate',
    description: '15% sample savings when booking directly with Haven Hotel.',
    discountPercent: 15,
    minNights: 1,
    active: true,
    expiresAt: '2027-06-30',
    isPlaceholder: true,
  },
  {
    id: 'promo-longstay20',
    code: 'LONGSTAY20',
    label: 'Extended Stay Benefit',
    description: '20% sample savings on stays of 4 nights or more.',
    discountPercent: 20,
    minNights: 4,
    active: true,
    expiresAt: '2027-06-30',
    isPlaceholder: true,
  },
  {
    id: 'promo-haven10',
    code: 'HAVEN10',
    label: 'Welcome Offer',
    description: '10% sample preview discount for returning guest inquiries.',
    discountPercent: 10,
    minNights: 1,
    active: true,
    expiresAt: '2027-12-31',
    isPlaceholder: true,
  },
];

export const INITIAL_OFFERS: SpecialOffer[] = [
  {
    id: 'offer-direct',
    title: 'Direct Booking Privilege',
    kicker: '15% Sample Savings',
    description:
      'Reserve directly through our online inquiry desk or WhatsApp concierge to preview a 15% sample discount on any room category.',
    promoCode: 'DIRECT15',
    roomId: 'room-deluxe-double',
    imageUrl: HOTEL_MEDIA.roomDouble,
    imagePosition: 'center',
    validNote: 'Editable Stage 1 sample offer — final terms confirmed by management.',
    isPlaceholder: true,
  },
  {
    id: 'offer-extended',
    title: 'Unhurried Addis Stay (4+ Nights)',
    kicker: '20% Sample Savings',
    description:
      'Designed for business travelers and extended family visits in Lideta. Apply code LONGSTAY20 on reservations of four nights or longer.',
    promoCode: 'LONGSTAY20',
    roomId: 'room-executive-suite',
    imageUrl: HOTEL_MEDIA.roomSuite,
    imagePosition: 'center',
    validNote: 'Minimum 4-night stay · Editable placeholder campaign.',
    isPlaceholder: true,
  },
  {
    id: 'offer-welcome',
    title: 'First-Visit Evening & Stay Package',
    kicker: '10% Sample Savings',
    description:
      'Enjoy a composed arrival experience with quiet rest and evening lounge dining inquiries included at reservation.',
    promoCode: 'HAVEN10',
    roomId: 'room-standard-double',
    imageUrl: HOTEL_MEDIA.diningCulinary,
    imagePosition: 'center',
    validNote: 'Dining hours & inclusions pending hotel confirmation.',
    isPlaceholder: true,
  },
];

export const INITIAL_TOUR_STOPS: VirtualTourStop[] = [
  {
    id: 'tour-exterior',
    title: 'Twilight Architectural Arrival',
    areaLabel: 'Exterior · Courtyard Entry',
    description:
      'Warm limestone masonry, recessed timber louver screens, and soft amber courtyard illumination welcome guests arriving in Geja Sefer.',
    imageUrl: HOTEL_MEDIA.heroArchitecture,
    imagePosition: 'center',
    hotspots: [
      { id: 'hs-ext-1', xPercent: 52, yPercent: 58, label: 'Enter Lobby', targetStopId: 'tour-lobby' },
    ],
  },
  {
    id: 'tour-lobby',
    title: 'Arrival Lobby & Lounge',
    areaLabel: 'Ground Floor · Public Space',
    description:
      'Warm travertine floors, vertical walnut screens, and tall daylight windows set a serene tone from arrival.',
    imageUrl: HOTEL_MEDIA.heroLobby,
    imagePosition: 'center',
    hotspots: [
      { id: 'hs-1', xPercent: 72, yPercent: 52, label: 'Evening Dining Bar', targetStopId: 'tour-dining' },
      { id: 'hs-2', xPercent: 38, yPercent: 45, label: 'Executive Suite', targetStopId: 'tour-suite' },
      { id: 'hs-ext-2', xPercent: 18, yPercent: 60, label: 'Exterior Facade', targetStopId: 'tour-exterior' },
    ],
  },
  {
    id: 'tour-suite',
    title: 'Executive Suite Salon',
    areaLabel: 'Upper Floor · Signature Suite',
    description:
      'Generous open-plan sitting room leading into a plush king sleeping sanctuary draped in sheer linen.',
    imageUrl: HOTEL_MEDIA.roomSuite,
    imagePosition: 'center',
    hotspots: [
      { id: 'hs-3', xPercent: 68, yPercent: 56, label: 'Deluxe Double', targetStopId: 'tour-double' },
      { id: 'hs-4', xPercent: 25, yPercent: 60, label: 'Family Room', targetStopId: 'tour-family' },
    ],
  },
  {
    id: 'tour-family',
    title: 'Family Room',
    areaLabel: 'Guest Floor · Group & Family',
    description:
      'Spacious sunlit suite uniting a queen sleeping space with an adjacent twin alcove for traveling families.',
    imageUrl: HOTEL_MEDIA.roomFamilySuiteNew,
    imagePosition: 'center',
    hotspots: [
      { id: 'hs-fam-1', xPercent: 74, yPercent: 54, label: 'Executive Suite', targetStopId: 'tour-suite' },
      { id: 'hs-fam-2', xPercent: 22, yPercent: 58, label: 'Morning Dining', targetStopId: 'tour-morning' },
    ],
  },
  {
    id: 'tour-double',
    title: 'Deluxe Double Room',
    areaLabel: 'Guest Floor · Double Category',
    description:
      'Natural oak joinery, soft taupe throws, writing desk, and stone-framed en-suite bathroom doorway.',
    imageUrl: HOTEL_MEDIA.roomDouble,
    imagePosition: 'center',
    hotspots: [
      { id: 'hs-5', xPercent: 80, yPercent: 52, label: 'Twin Room', targetStopId: 'tour-twin' },
      { id: 'hs-6', xPercent: 20, yPercent: 58, label: 'Standard Single', targetStopId: 'tour-single' },
    ],
  },
  {
    id: 'tour-twin',
    title: 'Twin Room',
    areaLabel: 'Guest Floor · Shared Stay',
    description:
      'Two neatly appointed single beds paired with central walnut table and woven wool rug.',
    imageUrl: HOTEL_MEDIA.roomTwin,
    imagePosition: 'center',
    hotspots: [
      { id: 'hs-7', xPercent: 60, yPercent: 48, label: 'Standard Single', targetStopId: 'tour-single' },
      { id: 'hs-8', xPercent: 28, yPercent: 60, label: 'Dining Lounge', targetStopId: 'tour-dining' },
    ],
  },
  {
    id: 'tour-single',
    title: 'Standard Single Room',
    areaLabel: 'Guest Floor · Individual Stay',
    description:
      'A calm, uncluttered sanctuary designed around restful sleep and morning daylight.',
    imageUrl: HOTEL_MEDIA.roomSingle,
    imagePosition: 'center',
    hotspots: [
      { id: 'hs-9', xPercent: 72, yPercent: 52, label: 'Morning Dining', targetStopId: 'tour-morning' },
    ],
  },
  {
    id: 'tour-morning',
    title: 'Morning Coffee & Breakfast Table',
    areaLabel: 'Ground Floor · Dining',
    description:
      'Artisanal morning pastries and Ethiopian coffee service laid on warm walnut tables in soft daylight.',
    imageUrl: HOTEL_MEDIA.diningCulinary,
    imagePosition: 'center',
    hotspots: [
      { id: 'hs-morn-1', xPercent: 66, yPercent: 48, label: 'Evening Bar Lounge', targetStopId: 'tour-dining' },
      { id: 'hs-morn-2', xPercent: 24, yPercent: 58, label: 'Return to Lobby', targetStopId: 'tour-lobby' },
    ],
  },
  {
    id: 'tour-dining',
    title: 'Restaurant & Bar Lounge',
    areaLabel: 'Ground Floor · Dining',
    description:
      'Dark walnut tables illuminated by soft brass lamps and a honed limestone bar counter for evening service.',
    imageUrl: HOTEL_MEDIA.diningLounge,
    imagePosition: 'center',
    hotspots: [
      { id: 'hs-10', xPercent: 50, yPercent: 42, label: 'Return to Lobby', targetStopId: 'tour-lobby' },
    ],
  },
];

export const INITIAL_FACILITIES: FacilityItem[] = [
  {
    id: 'fac-restaurant',
    name: 'Restaurant & Dining',
    category: 'Dining & Lounge',
    description:
      'All-day dining space offering freshly prepared meals, morning coffee, and unhurried evening service in a calm, softly lit room. Final menu and service hours to be confirmed.',
    hours: 'Hours pending confirmation',
    status: 'listed',
    imageUrl: HOTEL_MEDIA.diningCulinary,
    imageAlt: 'Representative photograph of Haven Hotel morning dining and coffee table',
  },
  {
    id: 'fac-bar-lounge',
    name: 'Bar & Lounge',
    category: 'Dining & Lounge',
    description:
      'An intimate lounge setting for afternoon tea, quiet conversation, or evening refreshments away from the pace of the city.',
    hours: 'Hours pending confirmation',
    status: 'listed',
    imageUrl: HOTEL_MEDIA.diningLounge,
    imageAlt: 'Representative photograph of Haven Hotel evening bar and lounge',
  },
  {
    id: 'fac-reception',
    name: 'Reception & Guest Assistance',
    category: 'Guest Services',
    description:
      'Attentive front-desk support for arrivals, room inquiries, local transport guidance, and direct reservation assistance.',
    hours: 'Available daily (24/7 pending confirmation)',
    status: 'listed',
    imageUrl: HOTEL_MEDIA.heroLobby,
    imageAlt: 'Representative photograph of Haven Hotel arrival lobby and reception lounge',
  },
  {
    id: 'fac-housekeeping',
    name: 'Daily Housekeeping',
    category: 'Guest Services',
    description:
      'Consistent, discreet room care, fresh linens, and replenishment tailored to each guest’s schedule.',
    hours: 'Daily morning & afternoon service',
    status: 'listed',
  },
  {
    id: 'fac-wifi',
    name: 'Complimentary Wi-Fi',
    category: 'Property Essentials',
    description:
      'Wireless internet access across guest rooms and common areas. Bandwidth speeds and coverage details are pending confirmation from hotel management.',
    hours: 'Placeholder — pending confirmation',
    status: 'pending_confirmation',
  },
  {
    id: 'fac-parking',
    name: 'On-Site Parking',
    category: 'Property Essentials',
    description:
      'Dedicated guest parking inquiry option. Capacity, security arrangements, and overnight parking availability are pending confirmation.',
    hours: 'Placeholder — pending confirmation',
    status: 'pending_confirmation',
  },
];

export const INITIAL_GALLERY: GalleryItem[] = [
  {
    id: 'gal-ext',
    title: 'Twilight Architectural Facade',
    category: 'Architecture',
    imageUrl: HOTEL_MEDIA.heroArchitecture,
    imagePosition: 'center',
    caption:
      'Limestone masonry, vertical timber screens, and warm courtyard lighting at dusk. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-1',
    title: 'Main Lobby & Arrival Lounge',
    category: 'Architecture',
    imageUrl: HOTEL_MEDIA.heroLobby,
    imagePosition: 'center',
    caption:
      'Warm travertine stone, sculpted timber screens, and natural daylight. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-2',
    title: 'Executive Suite Salon',
    category: 'Rooms & Suites',
    imageUrl: HOTEL_MEDIA.roomSuite,
    imagePosition: 'center',
    caption:
      'Open-plan living and sleeping composition designed for extended stays. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-morning',
    title: 'Morning Coffee & Breakfast Service',
    category: 'Dining & Lounge',
    imageUrl: HOTEL_MEDIA.diningCulinary,
    imagePosition: 'center',
    caption:
      'Freshly poured Ethiopian coffee and artisanal morning fare on warm walnut. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-3',
    title: 'Evening Dining Room & Bar',
    category: 'Dining & Lounge',
    imageUrl: HOTEL_MEDIA.diningLounge,
    imagePosition: 'center',
    caption:
      'Walnut tables, warm brass table lamps, and intimate limestone bar counter. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-fam',
    title: 'Family Room & Twin Alcove',
    category: 'Rooms & Suites',
    imageUrl: HOTEL_MEDIA.roomFamilySuiteNew,
    imagePosition: 'center',
    caption:
      'Expansive queen bedroom connected to a sunlit twin sleeping alcove. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-4',
    title: 'Deluxe Double Bedroom',
    category: 'Rooms & Suites',
    imageUrl: HOTEL_MEDIA.roomDouble,
    imagePosition: 'center',
    caption:
      'Soft ivory and taupe linens framed by diffused window light and oak joinery. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-std-double',
    title: 'Standard Double Room',
    category: 'Rooms & Suites',
    imageUrl: HOTEL_MEDIA.roomStandardDoubleNew,
    imagePosition: 'center',
    caption:
      'Ivory percale linens framed by slatted walnut paneling and soft sheer drapes. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-5',
    title: 'Limestone En-Suite Vanity Detail',
    category: 'Bathrooms',
    imageUrl: HOTEL_MEDIA.roomDouble,
    imagePosition: '82% 55%',
    caption:
      'Glimpse of stone vanity detailing and stacked fresh towels through the suite doorway. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-6',
    title: 'Twin Room Arrangement',
    category: 'Rooms & Suites',
    imageUrl: HOTEL_MEDIA.roomTwin,
    imagePosition: 'center',
    caption:
      'Two single beds paired with woven wool rug and central walnut bedside plinth. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-7',
    title: 'Standard Single Sanctuary',
    category: 'Rooms & Suites',
    imageUrl: HOTEL_MEDIA.roomSingle,
    imagePosition: 'center',
    caption:
      'Quiet individual accommodation with sheer linen curtains and brass reading light. Representative placeholder imagery.',
    isPlaceholder: true,
  },
  {
    id: 'gal-8',
    title: 'Lobby Materials & Seating',
    category: 'Details',
    imageUrl: HOTEL_MEDIA.heroLobby,
    imagePosition: '85% 75%',
    caption:
      'Low-profile oatmeal upholstery paired with honed travertine surfaces and ceramic vessels. Representative placeholder imagery.',
    isPlaceholder: true,
  },
];

export const INITIAL_REVIEWS: GuestReview[] = [
  {
    id: 'rev-1',
    guestName: 'Sample Guest — A. Bekele',
    guestOrigin: 'Business Traveler (Placeholder)',
    stayLabel: 'Executive Suite · Sample Entry',
    rating: 5,
    quote:
      'Placeholder testimonial — A calm, orderly atmosphere with responsive staff and comfortable rooms. Replace with verified guest feedback once collected.',
    published: true,
    isPlaceholder: true,
    createdAt: '2026-12-01',
  },
  {
    id: 'rev-2',
    guestName: 'Sample Guest — M. Laurent',
    guestOrigin: 'Visiting Addis Ababa (Placeholder)',
    stayLabel: 'Deluxe Double Room · Sample Entry',
    rating: 5,
    quote:
      'Placeholder testimonial — Clean interiors, natural light, and welcoming service throughout the stay. Not a verified customer review.',
    published: true,
    isPlaceholder: true,
    createdAt: '2026-12-05',
  },
  {
    id: 'rev-3',
    guestName: 'Sample Guest — S. Tadesse',
    guestOrigin: 'Family Stay (Placeholder)',
    stayLabel: 'Family Room · Sample Entry',
    rating: 4,
    quote:
      'Placeholder testimonial — Practical location in Lideta and spacious room layout suitable for families. Awaiting authentic guest reviews.',
    published: true,
    isPlaceholder: true,
    createdAt: '2026-12-10',
  },
];

function offsetDate(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().split('T')[0];
}

export const INITIAL_RESERVATIONS: Reservation[] = [
  {
    id: 'res-sample-1',
    referenceCode: 'HVN-2026-0104',
    roomId: 'room-executive-suite',
    roomName: 'Executive Suite',
    checkIn: offsetDate(1),
    checkOut: offsetDate(4),
    nights: 3,
    adults: 2,
    children: 0,
    roomCount: 1,
    nightlyRateUsd: 90,
    subtotalUsd: 270,
    discountUsd: 0,
    totalAmountUsd: 270,
    guestName: 'Dawit Mekonnen (Sample)',
    guestEmail: 'sample.guest1@example.com',
    guestPhone: '+251 91 000 1001',
    specialRequests: 'Quiet upper-floor room if available.',
    sendReminders: true,
    paymentMethodPreview: 'pay_at_hotel',
    status: 'confirmed',
    createdAt: offsetDate(-3),
    source: 'front_desk',
  },
  {
    id: 'res-sample-2',
    referenceCode: 'HVN-2026-0105',
    roomId: 'room-deluxe-double',
    roomName: 'Deluxe Double Room',
    checkIn: offsetDate(2),
    checkOut: offsetDate(5),
    nights: 3,
    adults: 2,
    children: 1,
    roomCount: 1,
    nightlyRateUsd: 65,
    subtotalUsd: 195,
    discountUsd: 29,
    promoCode: 'DIRECT15',
    totalAmountUsd: 166,
    guestName: 'Hanna Gebre (Sample)',
    guestEmail: 'sample.guest2@example.com',
    guestPhone: '+251 91 000 1002',
    specialRequests: 'Late arrival after 19:00.',
    sendReminders: true,
    paymentMethodPreview: 'telebirr_preview',
    status: 'pending_review',
    createdAt: offsetDate(-1),
    source: 'direct_web_preview',
  },
  {
    id: 'res-sample-3',
    referenceCode: 'HVN-2026-0106',
    roomId: 'room-twin',
    roomName: 'Twin Room',
    checkIn: offsetDate(-1),
    checkOut: offsetDate(2),
    nights: 3,
    adults: 2,
    children: 0,
    roomCount: 1,
    nightlyRateUsd: 50,
    subtotalUsd: 150,
    discountUsd: 0,
    totalAmountUsd: 150,
    guestName: 'Samuel Yohannes (Sample)',
    guestEmail: 'sample.guest3@example.com',
    guestPhone: '+251 91 000 1003',
    specialRequests: 'Morning coffee service request.',
    sendReminders: false,
    paymentMethodPreview: 'pay_at_hotel',
    status: 'checked_in',
    createdAt: offsetDate(-5),
    source: 'whatsapp_inquiry',
  },
  {
    id: 'res-sample-4',
    referenceCode: 'HVN-2026-0107',
    roomId: 'room-standard-single',
    roomName: 'Standard Single Room',
    checkIn: offsetDate(6),
    checkOut: offsetDate(8),
    nights: 2,
    adults: 1,
    children: 0,
    roomCount: 1,
    nightlyRateUsd: 35,
    subtotalUsd: 70,
    discountUsd: 0,
    totalAmountUsd: 70,
    guestName: 'Rahel Desta (Sample)',
    guestEmail: 'sample.guest4@example.com',
    guestPhone: '+251 91 000 1004',
    specialRequests: '',
    sendReminders: true,
    paymentMethodPreview: 'card_preview',
    status: 'cancelled',
    createdAt: offsetDate(-4),
    source: 'direct_web_preview',
  },
];

export const INITIAL_INQUIRIES: ContactInquiry[] = [
  {
    id: 'inq-1',
    name: 'Yonas Kebede (Sample)',
    email: 'sample.inquiry@example.com',
    phone: '+251 91 000 2020',
    subject: 'Group stay inquiry',
    message:
      'Sample message: Checking availability for three twin rooms for an upcoming two-night team visit.',
    createdAt: offsetDate(-2),
    status: 'new',
  },
];

export const INITIAL_GUEST_USER: GuestUser | null = null;

export const INITIAL_NOTIFICATIONS: AdminNotification[] = [
  {
    id: 'notif-1',
    title: 'New reservation request',
    detail: 'HVN-2026-0105 · Deluxe Double Room awaiting front-desk review.',
    timestamp: offsetDate(-1),
    read: false,
    kind: 'booking',
  },
  {
    id: 'notif-2',
    title: 'Group stay inquiry',
    detail: 'Yonas Kebede sent a contact form inquiry regarding twin rooms.',
    timestamp: offsetDate(-2),
    read: false,
    kind: 'inquiry',
  },
  {
    id: 'notif-3',
    title: 'Stage 1 preview backup notice',
    detail: 'Automated database backups will activate once Stage 2 backend is connected.',
    timestamp: offsetDate(0),
    read: true,
    kind: 'system',
  },
];
