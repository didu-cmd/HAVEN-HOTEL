import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { GalleryItem } from '../../types/hotel';
import { MediaFrame } from '../common/MediaFrame';
import { SectionHeading } from '../common/SectionHeading';

const GALLERY_CATEGORIES: ('All' | GalleryItem['category'])[] = [
  'All',
  'Rooms & Suites',
  'Bathrooms',
  'Dining & Lounge',
  'Architecture',
  'Details',
];

export const GalleryPage: React.FC = () => {
  const { gallery } = useHotel();
  const [activeCategory, setActiveCategory] = useState<
    'All' | GalleryItem['category']
  >('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleItems =
    activeCategory === 'All'
      ? gallery
      : gallery.filter((item) => item.category === activeCategory);

  const currentItem =
    lightboxIndex !== null ? visibleItems[lightboxIndex] : null;

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % visibleItems.length,
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visibleItems.length) % visibleItems.length,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, visibleItems.length]);

  return (
    <div className="bg-[var(--surface-canvas)] text-[var(--text-primary)] pt-28 lg:pt-36 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-12 border-b border-[var(--border-hairline)]">
          <SectionHeading
            kicker="Visual Archive"
            title="Gallery"
            description="Select any photograph to open the full-screen lightbox. Current imagery is representative Stage 1 placeholder photography pending final on-site hotel photography."
          />

          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]"
            role="tablist"
            aria-label="Filter gallery"
          >
            {GALLERY_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveCategory(category);
                    setLightboxIndex(null);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-8">
          {visibleItems.map((item, idx) => {
            const wide = idx % 5 === 0;
            return (
              <figure
                key={item.id}
                className={`group ${
                  wide ? 'sm:col-span-2 lg:col-span-8' : 'lg:col-span-4'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="block w-full text-left cursor-pointer"
                >
                  <MediaFrame
                    src={item.imageUrl}
                    alt={item.title}
                    objectPosition={item.imagePosition}
                    aspectClass={wide ? 'aspect-[16/9]' : 'aspect-[4/3]'}
                    imageClassName="group-hover:scale-[1.03]"
                    className="rounded-3xl shadow-md border border-[var(--border-hairline)]"
                  />
                  <figcaption className="mt-3">
                    <p className="font-serif text-xl group-hover:text-[var(--accent-gold-strong)] transition-colors">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {item.category}
                      {item.isPlaceholder ? ' · Placeholder image' : ''}
                    </p>
                  </figcaption>
                </button>
              </figure>
            );
          })}
        </div>
      </div>

      {currentItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#141311]/95 text-[#FAF8F4] flex flex-col justify-between p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={currentItem.title}
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="flex items-center justify-between gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs text-[#C7BCAE] tabular-nums">
              {lightboxIndex + 1} / {visibleItems.length} · {currentItem.category}
            </p>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close lightbox"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#E8E2D7] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.6} />
            </button>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center my-4 min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {visibleItems.length > 1 && (
              <button
                type="button"
                aria-label="Previous photograph"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + visibleItems.length) % visibleItems.length,
                  )
                }
                className="absolute left-0 sm:left-2 z-10 w-11 h-11 rounded-full flex items-center justify-center bg-[#161311]/80 text-[#FAF8F4] hover:bg-[#161311] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
              </button>
            )}

            <img
              src={currentItem.imageUrl}
              alt={currentItem.title}
              referrerPolicy="no-referrer"
              style={{ objectPosition: currentItem.imagePosition || 'center' }}
              className="max-h-[70vh] max-w-[90vw] w-auto h-auto object-contain rounded-2xl shadow-2xl"
            />

            {visibleItems.length > 1 && (
              <button
                type="button"
                aria-label="Next photograph"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % visibleItems.length)
                }
                className="absolute right-0 sm:right-2 z-10 w-11 h-11 rounded-full flex items-center justify-center bg-[#161311]/80 text-[#FAF8F4] hover:bg-[#161311] cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
              </button>
            )}
          </div>

          <div
            className="text-center max-w-2xl mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-2xl text-[#FAF8F4]">
              {currentItem.title}
            </h3>
            <p className="text-xs text-[#C7BCAE] mt-1.5 leading-relaxed">
              {currentItem.caption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
