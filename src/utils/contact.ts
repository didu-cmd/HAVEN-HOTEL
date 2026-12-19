import { HotelProfile } from '../types/hotel';

export function buildWhatsAppBookingUrl(
  whatsappNumber: string,
  details?: {
    roomName?: string;
    checkIn?: string;
    checkOut?: string;
    adults?: number;
    children?: number;
    roomCount?: number;
    referenceCode?: string;
    guestName?: string;
  },
): string {
  let message = 'Hello Haven Hotel, I would like to inquire about booking a stay.';

  if (details && details.roomName) {
    const lines = [
      'Hello Haven Hotel, I would like to confirm a reservation inquiry:',
      details.referenceCode ? `Reference: ${details.referenceCode}` : '',
      `Room: ${details.roomName}${details.roomCount ? ` (${details.roomCount} room${details.roomCount > 1 ? 's' : ''})` : ''}`,
      details.checkIn && details.checkOut
        ? `Dates: ${details.checkIn} to ${details.checkOut}`
        : '',
      details.adults
        ? `Guests: ${details.adults} Adult${details.adults > 1 ? 's' : ''}${
            details.children ? `, ${details.children} Child${details.children > 1 ? 'ren' : ''}` : ''
          }`
        : '',
      details.guestName ? `Guest Name: ${details.guestName}` : '',
    ].filter(Boolean);
    message = lines.join('\n');
  }

  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function getGoogleMapsDirectionsUrl(hotel: HotelProfile): string {
  const query = `${hotel.name}, ${hotel.address}, ${hotel.city}, ${hotel.country}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

export function getGoogleMapsEmbedUrl(hotel: HotelProfile): string {
  const query = `${hotel.address}, ${hotel.city}, ${hotel.country}`;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}
