import React, { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { MediaFrame } from '../common/MediaFrame';
import { SectionHeading } from '../common/SectionHeading';

export const OffersPage: React.FC = () => {
  const { offers, promoCodes, openBookingModal } = useHotel();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    }
  };

  return (
    <div className="bg-[var(--surface-canvas)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="pb-12 border-b border-[var(--border-hairline)]">
          <SectionHeading
            kicker="Direct Booking Privileges"
            title="Special Offers & Promo Codes"
            description="Sample promotional campaigns prepared for Stage 1 review. Codes below apply live discount math inside the booking modal and can be managed from the Operations Console."
          />
        </div>

        {/* Visual Offer Cards */}
        <div className="divide-y divide-[var(--border-hairline)]">
          {offers.map((offer, idx) => (
            <article
              key={offer.id}
              className="py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
            >
              <div
                className={`lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}
              >
                <MediaFrame
                  src={offer.imageUrl}
                  alt={offer.title}
                  objectPosition={offer.imagePosition}
                  aspectClass="aspect-[16/10]"
                  className="rounded-3xl shadow-xl border border-[var(--border-hairline)]"
                />
              </div>
              <div
                className={`lg:col-span-6 space-y-5 ${
                  idx % 2 === 1 ? 'lg:order-1' : ''
                }`}
              >
                <p className="text-xs font-medium tracking-[0.14em] text-[var(--accent-gold-strong)]">
                  {offer.kicker} · Placeholder campaign
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl text-[var(--text-primary)]">
                  {offer.title}
                </h2>
                <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-[1.75]">
                  {offer.description}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {offer.validNote}
                </p>

                <div className="pt-4 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleCopy(offer.promoCode)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[var(--border-strong)] font-mono text-xs text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    {copiedCode === offer.promoCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2F5D46]" strokeWidth={1.6} />
                        Copied {offer.promoCode}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {offer.promoCode}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openBookingModal({
                        roomId: offer.roomId,
                        promoCode: offer.promoCode,
                      })
                    }
                    className="px-6 py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] inline-flex items-center gap-2 hover:bg-[var(--btn-primary-hover)] cursor-pointer"
                  >
                    Apply to Booking
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Active Promo Ledger */}
        <section className="mt-10 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-sm p-8">
          <h3 className="font-serif text-2xl text-[var(--text-primary)] mb-5">
            Available Promo Codes (Sample)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-hairline)] text-[11px] font-medium tracking-[0.08em] text-[var(--text-muted)]">
                <tr>
                  <th className="py-3 pr-4">Code</th>
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4 text-right">Discount</th>
                  <th className="py-3 px-4 text-right">Min Stay</th>
                  <th className="py-3 pl-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {promoCodes.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-[var(--text-primary)]">
                      {p.code}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      {p.label}
                    </td>
                    <td className="py-3 px-4 text-right font-medium tabular-nums">
                      {p.discountPercent}%
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-xs text-[var(--text-muted)]">
                      {p.minNights} night{p.minNights > 1 ? 's' : ''}
                    </td>
                    <td className="py-3 pl-4 text-right text-xs font-medium">
                      <span
                        className={
                          p.active ? 'text-[#2F5D46]' : 'text-[var(--text-muted)]'
                        }
                      >
                        {p.active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
