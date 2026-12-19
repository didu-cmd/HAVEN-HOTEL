import React from 'react';
import { Check, X } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { MediaFrame } from '../common/MediaFrame';
import { Modal } from '../common/Modal';

export const RoomCompareDrawer: React.FC = () => {
  const {
    rooms,
    compareRoomIds,
    toggleCompareRoom,
    clearCompareRooms,
    compareOpen,
    setCompareOpen,
    formatPrice,
    openBookingModal,
  } = useHotel();

  const selectedRooms = rooms.filter((r) => compareRoomIds.includes(r.id));

  return (
    <>
      {/* Discreet comparison bar when user picks rooms */}
      {selectedRooms.length > 0 && !compareOpen && (
        <div className="fixed bottom-5 left-5 z-30 rounded-full bg-[var(--surface-elevated)]/96 backdrop-blur-md border border-[var(--border-strong)] shadow-[0_14px_36px_rgba(0,0,0,0.18)] pl-5 pr-3 py-2 flex items-center gap-3.5 max-w-[90vw]">
          <p className="text-xs font-medium text-[var(--text-primary)] whitespace-nowrap tabular-nums">
            {selectedRooms.length} room{selectedRooms.length > 1 ? 's' : ''} selected
          </p>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="px-4 py-1.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold hover:bg-[var(--btn-primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Compare Rooms
          </button>
          <button
            type="button"
            onClick={clearCompareRooms}
            aria-label="Clear room comparison"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
        </div>
      )}

      {/* Side-by-side comparison modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Room Comparison"
        subtitle="Compare up to three categories side by side (sample rates & estimated dimensions)"
        maxWidthClass="max-w-5xl"
      >
        <div className="p-6 sm:p-8 overflow-x-auto">
          {selectedRooms.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] text-center py-8">
              Select rooms on the Rooms & Suites page to compare specifications.
            </p>
          ) : (
            <table className="w-full text-left text-sm min-w-[600px]">
              <thead>
                <tr className="border-b border-[var(--border-hairline)]">
                  <th className="py-3 pr-4 text-xs font-medium text-[var(--text-muted)] w-40 align-top">
                    Specification
                  </th>
                  {selectedRooms.map((room) => (
                    <th key={room.id} className="py-3 px-4 align-top">
                      <div className="relative">
                        <MediaFrame
                          src={room.imageUrl}
                          alt={room.imageAlt}
                          objectPosition={room.imagePosition}
                          aspectClass="aspect-[16/10]"
                          className="mb-3 rounded-2xl"
                        />
                        <button
                          type="button"
                          onClick={() => toggleCompareRoom(room.id)}
                          aria-label={`Remove ${room.name}`}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center bg-[#161311]/75 text-white hover:bg-[#161311] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                      <p className="font-serif text-xl font-medium text-[var(--text-primary)]">
                        {room.name}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-xs sm:text-sm">
                <tr>
                  <td className="py-3.5 pr-4 text-[var(--text-muted)]">
                    Sample Nightly Rate
                  </td>
                  {selectedRooms.map((room) => (
                    <td
                      key={room.id}
                      className="py-3.5 px-4 font-serif text-2xl text-[var(--text-primary)] tabular-nums"
                    >
                      {formatPrice(room.nightlyRateUsd)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 text-[var(--text-muted)]">
                    Bed Configuration
                  </td>
                  {selectedRooms.map((room) => (
                    <td key={room.id} className="py-3.5 px-4 text-[var(--text-primary)]">
                      {room.bedConfiguration}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 text-[var(--text-muted)]">
                    Max Occupancy
                  </td>
                  {selectedRooms.map((room) => (
                    <td
                      key={room.id}
                      className="py-3.5 px-4 text-[var(--text-primary)] tabular-nums"
                    >
                      {room.maxOccupancy} guest{room.maxOccupancy > 1 ? 's' : ''}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 text-[var(--text-muted)]">
                    Floor Area (est.)
                  </td>
                  {selectedRooms.map((room) => (
                    <td key={room.id} className="py-3.5 px-4 text-[var(--text-primary)]">
                      {room.sizeSqm}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 text-[var(--text-muted)] align-top">
                    Key Amenities
                  </td>
                  {selectedRooms.map((room) => (
                    <td key={room.id} className="py-3.5 px-4 align-top">
                      <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                        {room.amenities.map((amenity) => (
                          <li key={amenity} className="flex items-start gap-2">
                            <Check
                              className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0 mt-0.5"
                              strokeWidth={1.6}
                            />
                            <span>{amenity}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-4 pr-4" />
                  {selectedRooms.map((room) => (
                    <td key={room.id} className="py-4 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          setCompareOpen(false);
                          openBookingModal({ roomId: room.id });
                        }}
                        className="w-full py-2.5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-xs font-semibold tracking-[0.04em] hover:bg-[var(--btn-primary-hover)] cursor-pointer"
                      >
                        Book This Room
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </Modal>
    </>
  );
};
