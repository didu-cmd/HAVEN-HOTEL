import React, { useState } from 'react';
import { useHotel } from '../../context/HotelContext';
import { Modal } from './Modal';

export const CookieBanner: React.FC = () => {
  const { cookiePreferences, saveCookiePreferences, route } = useHotel();
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [analytics, setAnalytics] = useState(cookiePreferences.analytics);
  const [marketing, setMarketing] = useState(cookiePreferences.marketing);

  if (cookiePreferences.decided || route === 'admin' || route === 'reception') return null;

  return (
    <>
      <div
        role="region"
        aria-label="Cookie and privacy preferences"
        className="fixed bottom-5 left-5 right-20 sm:right-auto z-30 max-w-md rounded-2xl bg-[var(--surface-elevated)]/95 backdrop-blur-md border border-[var(--border-strong)] shadow-[0_16px_40px_rgba(0,0,0,0.16)] p-4 sm:p-5"
      >
        <p className="text-xs font-semibold text-[var(--text-primary)]">
          Privacy & Local Preferences
        </p>
        <p className="text-[11px] text-[var(--text-muted)] leading-relaxed mt-1">
          Haven Hotel uses essential local storage to keep your booking draft,
          language, currency, and theme preferences. Optional analytics remain
          off until approved.
        </p>
        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              saveCookiePreferences({ analytics: true, marketing: true })
            }
            className="px-4 py-1.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-medium hover:bg-[var(--btn-primary-hover)] transition-colors cursor-pointer"
          >
            Accept All
          </button>
          <button
            type="button"
            onClick={() =>
              saveCookiePreferences({ analytics: false, marketing: false })
            }
            className="px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] text-xs text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="text-xs text-[var(--text-muted)] underline underline-offset-4 hover:text-[var(--text-primary)] cursor-pointer"
          >
            Customize
          </button>
        </div>
      </div>

      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Privacy & Cookie Preferences"
        subtitle="Manage optional analytics and marketing settings"
        maxWidthClass="max-w-md"
      >
        <div className="p-6 space-y-5 text-sm">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
            <div>
              <p className="font-medium text-[var(--text-primary)]">
                Essential Preferences
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Required for language, currency, theme, and booking draft state.
              </p>
            </div>
            <span className="text-xs text-[var(--accent-gold-strong)] font-medium shrink-0">
              Always on
            </span>
          </div>

          <label className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-hairline)] cursor-pointer">
            <div>
              <p className="font-medium text-[var(--text-primary)]">
                Analytics (Google Analytics ready)
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Helps understand page usage once configured in Stage 2.
              </p>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="mt-1"
            />
          </label>

          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="font-medium text-[var(--text-primary)]">
                Promotional Communications
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Remembers dismissed direct-booking offers and reminders.
              </p>
            </div>
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="mt-1"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              saveCookiePreferences({ analytics, marketing });
              setCustomizeOpen(false);
            }}
            className="w-full py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-medium tracking-[0.05em] hover:bg-[var(--btn-primary-hover)] transition-colors cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </Modal>
    </>
  );
};
