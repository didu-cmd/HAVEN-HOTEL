import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  MapPin,
  Phone,
} from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import {
  buildWhatsAppBookingUrl,
  getGoogleMapsDirectionsUrl,
} from '../../utils/contact';
import { SectionHeading } from '../common/SectionHeading';

export const ContactPage: React.FC = () => {
  const { hotelProfile, addInquiry, openBookingModal } = useHotel();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Room availability inquiry');
  const [message, setMessage] = useState('');
  // Spam protection: honeypot + arithmetic check
  const [honeypot, setHoneypot] = useState('');
  const challenge = useMemo(() => {
    const a = 3;
    const b = 4;
    return { a, b, answer: String(a + b) };
  }, []);
  const [spamAnswer, setSpamAnswer] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const whatsappUrl = buildWhatsAppBookingUrl(hotelProfile.whatsappNumber);
  const directionsUrl = getGoogleMapsDirectionsUrl(hotelProfile);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot.trim() !== '') {
      // Silently ignore automated bots
      return;
    }
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!message.trim() || message.trim().length < 10) {
      setError('Please include a brief message (at least 10 characters).');
      return;
    }
    if (spamAnswer.trim() !== challenge.answer) {
      setError(`Please solve the spam check (${challenge.a} + ${challenge.b}).`);
      return;
    }

    setError(null);
    addInquiry({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      subject: subject.trim(),
      message: message.trim(),
    });
    setSubmitted(true);
    setName('');
    setEmail('');
    setPhone('');
    setMessage('');
    setSpamAnswer('');
  };

  return (
    <div className="bg-[var(--surface-canvas)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="pb-12 border-b border-[var(--border-hairline)]">
          <SectionHeading
            kicker="Contact & Direct Assistance"
            title="Speak with Haven Hotel."
            description="Reach our front desk directly by telephone or WhatsApp for room availability, arrival coordination, or group inquiries."
          />
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          <div className="lg:col-span-5 space-y-10">
            <div className="space-y-6 pb-8 border-b border-[var(--border-hairline)]">
              <div>
                <p className="text-[11px] font-medium tracking-[0.12em] text-[var(--accent-gold-strong)] mb-2">
                  Telephone (Click to Call)
                </p>
                <a
                  href={`tel:${hotelProfile.phoneRaw}`}
                  className="inline-flex items-center gap-2.5 font-serif text-3xl text-[var(--text-primary)] hover:text-[var(--accent-gold-strong)] transition-colors tabular-nums"
                >
                  <Phone className="w-5 h-5 text-[var(--accent-gold)]" strokeWidth={1.5} />
                  {hotelProfile.phoneDisplay}
                </a>
              </div>

              <div>
                <p className="text-[11px] font-medium tracking-[0.12em] text-[var(--accent-gold-strong)] mb-2">
                  WhatsApp Booking Desk
                </p>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] transition-colors"
                >
                  Start Prefilled WhatsApp Inquiry
                  <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
                </a>
              </div>
            </div>

            <div className="space-y-4 text-sm text-[var(--text-secondary)]">
              <p className="text-[11px] font-medium tracking-[0.12em] text-[var(--accent-gold-strong)]">
                Hotel Location
              </p>
              <div className="flex items-start gap-3">
                <MapPin
                  className="w-4 h-4 text-[var(--accent-gold)] shrink-0 mt-1"
                  strokeWidth={1.5}
                />
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    {hotelProfile.name}
                  </p>
                  <p>
                    {hotelProfile.address}, {hotelProfile.city},{' '}
                    {hotelProfile.country}
                  </p>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-primary)] border-b border-[var(--border-strong)] pb-0.5 hover:border-[var(--accent-gold)]"
                  >
                    Get Directions
                    <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-8 border-t border-[var(--border-hairline)]">
              <h3 className="font-serif text-2xl text-[var(--text-primary)]">
                Ready to reserve a room?
              </h3>
              <button
                type="button"
                onClick={() => openBookingModal()}
                className="mt-4 px-6 py-2.5 rounded-full border border-[var(--border-strong)] text-xs font-medium tracking-[0.04em] text-[var(--text-primary)] hover:bg-[var(--btn-primary-bg)] hover:text-[var(--btn-primary-fg)] transition-colors cursor-pointer"
              >
                Book Your Stay
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-sm p-8 sm:p-10">
            <h2 className="font-serif text-3xl text-[var(--text-primary)]">
              Send an Inquiry
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Protected with honeypot & human verification check. Submissions are
              stored locally inside the Operations Console during Stage 1.
            </p>

            {submitted && (
              <div className="mt-6 p-4 rounded-2xl bg-[#EEF4F0] dark:bg-[#1A2921] border border-[#C6D8CC] dark:border-[#345443] flex items-start gap-3 text-sm text-[#2F5D46] dark:text-[#96C7AA]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <p className="font-medium">Inquiry recorded in Stage 1 preview.</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              {/* Hidden honeypot field */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="sr-only"
                aria-hidden="true"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-4 py-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full px-4 py-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 9X XXX XXXX (Optional)"
                  className="w-full px-4 py-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] tabular-nums"
                />
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
                >
                  <option value="Room availability inquiry">
                    Room availability inquiry
                  </option>
                  <option value="Group or corporate stay">
                    Group or corporate stay
                  </option>
                  <option value="Dining & facilities confirmation">
                    Dining & facilities confirmation
                  </option>
                  <option value="Arrival & directions">
                    Arrival & directions
                  </option>
                </select>
              </div>

              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your preferred dates, room type, or any questions..."
                className="w-full px-4 py-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />

              <div className="max-w-xs">
                <label className="block text-[11px] font-medium tracking-[0.08em] text-[var(--text-muted)] mb-1.5">
                  Spam check: What is {challenge.a} + {challenge.b}?
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={spamAnswer}
                  onChange={(e) => setSpamAnswer(e.target.value)}
                  placeholder="Enter answer"
                  className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[#F9F0F0] dark:bg-[#2A1919] border border-[#E6CECE] dark:border-[#5C3030] text-xs text-[#8B3A3A] dark:text-[#E59898]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="px-8 py-3.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] cursor-pointer"
              >
                Send Message
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
