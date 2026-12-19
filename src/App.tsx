/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookingModal } from './components/booking/BookingModal';
import { RoomCompareDrawer } from './components/booking/RoomCompareDrawer';
import { CookieBanner } from './components/common/CookieBanner';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { FloatingActions } from './components/common/FloatingActions';
import { SmartSearchModal } from './components/common/SmartSearchModal';
import { HomePage } from './components/home/HomePage';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { AboutPage } from './components/pages/AboutPage';
import { ContactPage } from './components/pages/ContactPage';
import { FacilitiesPage } from './components/pages/FacilitiesPage';
import { GalleryPage } from './components/pages/GalleryPage';
import { GuestPortalPage } from './components/pages/GuestPortalPage';
import { LocationPage } from './components/pages/LocationPage';
import { NotFoundPage } from './components/pages/NotFoundPage';
import { OffersPage } from './components/pages/OffersPage';
import { ReviewsPage } from './components/pages/ReviewsPage';
import { RoomDetailPage } from './components/pages/RoomDetailPage';
import { RoomsPage } from './components/pages/RoomsPage';
import { VirtualTourPage } from './components/pages/VirtualTourPage';
import { ReceptionPortal } from './components/reception/ReceptionPortal';
import { HotelProvider, useHotel } from './context/HotelContext';

const RouteSkeleton: React.FC = () => (
  <div className="max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12 pt-36 pb-24 space-y-8">
    <div className="h-4 w-32 skeleton-shimmer" />
    <div className="h-12 w-2/3 max-w-xl skeleton-shimmer" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
      <div className="aspect-[4/3] skeleton-shimmer" />
      <div className="space-y-4 py-4">
        <div className="h-6 w-1/2 skeleton-shimmer" />
        <div className="h-4 w-full skeleton-shimmer" />
        <div className="h-4 w-5/6 skeleton-shimmer" />
      </div>
    </div>
  </div>
);

const AppShell: React.FC = () => {
  const { route, routeLoading } = useHotel();

  if (route === 'reception' || route === 'admin') {
    return <ReceptionPortal />;
  }

  const renderPage = () => {
    switch (route) {
      case 'rooms':
        return <RoomsPage />;
      case 'room-detail':
        return <RoomDetailPage />;
      case 'facilities':
        return <FacilitiesPage />;
      case 'gallery':
        return <GalleryPage />;
      case 'offers':
        return <OffersPage />;
      case 'tour':
        return <VirtualTourPage />;
      case 'about':
        return <AboutPage />;
      case 'location':
        return <LocationPage />;
      case 'reviews':
        return <ReviewsPage />;
      case 'contact':
        return <ContactPage />;
      case 'guest':
        return <GuestPortalPage />;
      case 'not-found':
        return <NotFoundPage />;
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        {routeLoading ? (
          <RouteSkeleton />
        ) : (
          <div key={route} className="animate-haven-enter">
            {renderPage()}
          </div>
        )}
      </main>
      <Footer />
      <BookingModal />
      <RoomCompareDrawer />
      <SmartSearchModal />
      <FloatingActions />
      <CookieBanner />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <HotelProvider>
        <AppShell />
      </HotelProvider>
    </ErrorBoundary>
  );
}
