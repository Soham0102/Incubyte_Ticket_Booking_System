import { useState, useEffect } from 'react';
import { Calendar, MapPin, Ticket, XCircle, CheckCircle, Clock } from 'lucide-react';
import { Booking } from '../types';
import { getMyBookings, cancelBooking } from '../api/bookings';
import toast from 'react-hot-toast';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);

  async function fetchBookings() {
    setLoading(true);
    try {
      const data = await getMyBookings();
      setBookings(data);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchBookings(); }, []);

  async function handleCancel(bookingId: string) {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    setCancelling(bookingId);
    try {
      await cancelBooking(bookingId);
      toast.success('Booking cancelled. Tickets returned.');
      fetchBookings();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message ?? 'Cancellation failed');
    } finally {
      setCancelling(null);
    }
  }

  function canCancel(booking: Booking): boolean {
    return booking.status === 'CONFIRMED' && new Date(booking.event.dateTime) > new Date();
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-white mb-6">My Bookings</h1>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl h-32 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-bold text-white mb-2">My Bookings</h1>
      <p className="text-gray-400 mb-8">Your complete booking history</p>

      {bookings.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🎟️</div>
          <h3 className="text-xl font-semibold text-gray-300 mb-2">No bookings yet</h3>
          <p className="text-gray-500 mb-6">Head over to Events to find something exciting!</p>
          <a href="/" className="inline-block bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors">
            Browse Events
          </a>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map(booking => (
            <div
              key={booking.id}
              className={`bg-gray-900 border rounded-xl p-5 transition-all ${
                booking.status === 'CANCELLED' ? 'border-gray-800 opacity-60' : 'border-gray-700'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  {/* Event name and status */}
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="text-lg font-semibold text-white truncate">{booking.event.name}</h3>
                    {booking.status === 'CONFIRMED' ? (
                      <span className="flex items-center gap-1 text-xs bg-green-900/50 text-green-400 border border-green-800 px-2.5 py-0.5 rounded-full shrink-0">
                        <CheckCircle className="w-3 h-3" />
                        Confirmed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs bg-red-900/50 text-red-400 border border-red-800 px-2.5 py-0.5 rounded-full shrink-0">
                        <XCircle className="w-3 h-3" />
                        Cancelled
                      </span>
                    )}
                  </div>

                  {/* Booking details */}
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-2">
                    <div className="flex items-center gap-1.5 text-sm text-gray-400">
                      <Calendar className="w-3.5 h-3.5 text-gray-500" />
                      <span>Event: {formatDate(booking.event.dateTime)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm text-gray-400">
                      <Ticket className="w-3.5 h-3.5 text-gray-500" />
                      <span>{booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm text-gray-400">
                      <MapPin className="w-3.5 h-3.5 text-gray-500" />
                      <span>{booking.event.venue ?? 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm text-gray-400">
                      <Clock className="w-3.5 h-3.5 text-gray-500" />
                      <span>Booked: {formatDate(booking.bookedAt)}</span>
                    </div>
                  </div>
                </div>

                {/* Price + cancel */}
                <div className="text-right shrink-0">
                  <p className="text-xl font-bold text-emerald-400">₹{booking.totalPrice.toFixed(2)}</p>
                  <p className="text-xs text-gray-500 mb-3">Total paid</p>
                  {canCancel(booking) && (
                    <button
                      onClick={() => handleCancel(booking.id)}
                      disabled={cancelling === booking.id}
                      className="text-xs bg-red-900/30 hover:bg-red-900/50 disabled:opacity-50 text-red-400 border border-red-800 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      {cancelling === booking.id ? 'Cancelling…' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
