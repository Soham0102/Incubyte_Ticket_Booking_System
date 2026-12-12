import { useState } from 'react';
import { Calendar, MapPin, Tag, Ticket, Users } from 'lucide-react';
import { Event } from '../types';
import { bookTickets } from '../api/events';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

interface Props {
  event: Event;
  onBooked?: () => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  CONCERT:    'bg-pink-900/50 text-pink-300 border-pink-800',
  CONFERENCE: 'bg-blue-900/50 text-blue-300 border-blue-800',
  SPORTS:     'bg-green-900/50 text-green-300 border-green-800',
  THEATRE:    'bg-purple-900/50 text-purple-300 border-purple-800',
  OTHER:      'bg-gray-800 text-gray-300 border-gray-700',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit',
  });
}

export function EventCard({ event, onBooked }: Props) {
  const { isAuthenticated } = useAuth();
  const [ticketCount, setTicketCount] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showBooking, setShowBooking] = useState(false);

  const isPast = new Date(event.dateTime) <= new Date();
  const isSoldOut = event.seatsAvailable === 0;
  const isDisabled = isPast || isSoldOut;

  async function handleBook() {
    if (!isAuthenticated) {
      toast.error('Please log in to book tickets');
      return;
    }
    setLoading(true);
    try {
      await bookTickets(event.id, ticketCount);
      toast.success(`Booked ${ticketCount} ticket${ticketCount > 1 ? 's' : ''} for ${event.name}!`);
      setShowBooking(false);
      setTicketCount(1);
      onBooked?.();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message ?? 'Booking failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden hover:border-gray-700 transition-all group">
      {/* Category banner */}
      <div className="h-1.5 bg-gradient-to-r from-indigo-600 to-purple-600" />

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-white truncate group-hover:text-indigo-300 transition-colors">
              {event.name}
            </h3>
            <p className="text-xs text-gray-500 font-mono mt-0.5">{event.code}</p>
          </div>
          <span className={`text-xs px-2.5 py-1 rounded-full border font-medium shrink-0 ${CATEGORY_COLORS[event.category]}`}>
            {event.category}
          </span>
        </div>

        {/* Details */}
        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-gray-500" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Calendar className="w-3.5 h-3.5 shrink-0 text-gray-500" />
            <span>{formatDate(event.dateTime)} at {formatTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Users className="w-3.5 h-3.5 text-gray-500" />
              <span>
                {isSoldOut
                  ? <span className="text-red-400 font-medium">Sold out</span>
                  : <span>{event.seatsAvailable} seats left</span>
                }
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-emerald-400">
              <Tag className="w-3.5 h-3.5" />
              <span>₹{event.ticketPrice.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Booking UI */}
        {!isDisabled && isAuthenticated && showBooking ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-400">Tickets:</label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setTicketCount(c => Math.max(1, c - 1))}
                  className="w-7 h-7 rounded-lg bg-gray-800 hover:bg-gray-700 text-white flex items-center justify-center font-bold transition-colors"
                >
                  −
                </button>
                <span className="w-8 text-center text-white font-semibold">{ticketCount}</span>
                <button
                  onClick={() => setTicketCount(c => Math.min(event.seatsAvailable, c + 1))}
                  className="w-7 h-7 rounded-lg bg-gray-800 hover:bg-gray-700 text-white flex items-center justify-center font-bold transition-colors"
                >
                  +
                </button>
              </div>
              <span className="text-xs text-gray-500 ml-auto">
                Total: <span className="text-emerald-400 font-semibold">₹{(event.ticketPrice * ticketCount).toFixed(2)}</span>
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleBook}
                disabled={loading}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium py-2 rounded-lg transition-colors"
              >
                {loading ? 'Booking…' : 'Confirm Booking'}
              </button>
              <button
                onClick={() => setShowBooking(false)}
                className="px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => {
              if (!isAuthenticated) {
                toast.error('Please log in to book tickets');
                return;
              }
              setShowBooking(true);
            }}
            disabled={isDisabled}
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
              isDisabled
                ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
          >
            <Ticket className="w-4 h-4" />
            {isPast ? 'Event Ended' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
          </button>
        )}
      </div>
    </div>
  );
}
