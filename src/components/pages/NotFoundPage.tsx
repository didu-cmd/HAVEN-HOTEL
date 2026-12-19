import React from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';

export const NotFoundPage: React.FC = () => {
  const { navigate, setSearchOpen } = useHotel();

  return (
    <div className="min-h-[75vh] bg-[var(--surface-canvas)] flex items-center justify-center px-6 py-32 text-center">
      <div className="max-w-lg">
        <p className="font-mono text-xs tracking-[0.2em] text-[var(--accent-gold-strong)] mb-4">
          404 · Page Not Found
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[var(--text-primary)] leading-tight">
          This corner of Haven Hotel could not be found.
        </h1>
        <p className="mt-4 text-sm text-[var(--text-muted)] leading-relaxed">
          The address you followed may have moved or been mistyped. Return to
          our homepage or search rooms and services directly.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="px-6 py-3 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] inline-flex items-center gap-2 hover:bg-[var(--btn-primary-hover)] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            Return Home
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="px-6 py-3 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-2 hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" strokeWidth={1.5} />
            Search Hotel
          </button>
        </div>
      </div>
    </div>
  );
};
