import React from 'react';
import { Star } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { SectionHeading } from '../common/SectionHeading';

export const ReviewsPage: React.FC = () => {
  const { reviews, openBookingModal, navigate } = useHotel();
  const publishedReviews = reviews.filter((r) => r.published);

  return (
    <div className="bg-[var(--surface-canvas)] text-[var(--text-primary)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="pb-12 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <SectionHeading
            kicker="Guest Testimonials"
            title="Reviews & Impressions"
            description="Sample entries are explicitly marked as placeholders until genuine guest reviews are submitted through the Guest Portal and approved by hotel staff."
          />
          <button
            type="button"
            onClick={() => navigate('guest')}
            className="self-start lg:self-auto text-xs font-medium text-[var(--accent-gold-strong)] underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Submit Feedback via Guest Portal
          </button>
        </div>

        {publishedReviews.length === 0 ? (
          <div className="py-20 text-center border-b border-[var(--border-hairline)]">
            <p className="font-serif text-2xl">No published reviews yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {publishedReviews.map((review) => (
              <article
                key={review.id}
                className="py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start"
              >
                <div className="lg:col-span-4 space-y-2">
                  <div
                    className="flex items-center gap-1"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {Array.from({ length: 5 }, (_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < review.rating
                            ? 'fill-[#A68A56] text-[#A68A56]'
                            : 'text-[var(--border-strong)]'
                        }`}
                        strokeWidth={1.5}
                      />
                    ))}
                  </div>
                  <h2 className="font-serif text-2xl">{review.guestName}</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {review.guestOrigin} · {review.stayLabel}
                  </p>
                  {review.isPlaceholder && (
                    <span className="inline-block text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[#8A6118] dark:text-[#DFBF86]">
                      Placeholder sample — not a verified customer review
                    </span>
                  )}
                </div>

                <div className="lg:col-span-8">
                  <blockquote className="font-serif italic text-2xl sm:text-[26px] leading-[1.45]">
                    “{review.quote}”
                  </blockquote>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-14 rounded-3xl bg-[var(--surface-ivory)] border border-[var(--border-hairline)] shadow-sm p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h3 className="font-serif text-2xl">
              Planning a stay at Haven Hotel?
            </h3>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Reserve directly or contact our front desk for personalized assistance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openBookingModal()}
            className="px-7 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] cursor-pointer whitespace-nowrap"
          >
            Book Your Stay
          </button>
        </div>
      </div>
    </div>
  );
};
