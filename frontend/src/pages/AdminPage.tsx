import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, PlusCircle } from 'lucide-react';
import { Event } from '../types';
import { getEvents, deleteEvent, addSeats } from '../api/events';
import { EventModal } from '../components/EventModal';
import toast from 'react-hot-toast';

export function AdminPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalEvent, setModalEvent] = useState<Event | null | undefined>(undefined);
  const [addSeatsEventId, setAddSeatsEventId] = useState<string | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState(50);
  const [addingSeats, setAddingSeats] = useState(false);

  async function fetchEvents() {
    setLoading(true);
    try {
      const data = await getEvents();
      setEvents(data);
    } catch {
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchEvents(); }, []);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await deleteEvent(id);
      toast.success('Event deleted');
      fetchEvents();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message ?? 'Delete failed');
    }
  }

  async function handleAddSeats(eventId: string) {
    setAddingSeats(true);
    try {
      await addSeats(eventId, seatsToAdd);
      toast.success(`Added ${seatsToAdd} seats`);
      setAddSeatsEventId(null);
      fetchEvents();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message ?? 'Failed to add seats');
    } finally {
      setAddingSeats(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-gray-400 mt-1">Manage events and ticket inventory</p>
        </div>
        <button
          onClick={() => setModalEvent(null)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Event
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p className="text-sm text-gray-400">Total Events</p>
          <p className="text-2xl font-bold text-white mt-1">{events.length}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p className="text-sm text-gray-400">Total Seats Available</p>
          <p className="text-2xl font-bold text-white mt-1">
            {events.reduce((sum, e) => sum + e.seatsAvailable, 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p className="text-sm text-gray-400">Sold Out Events</p>
          <p className="text-2xl font-bold text-red-400 mt-1">
            {events.filter(e => e.seatsAvailable === 0).length}
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p className="text-sm text-gray-400">Avg Ticket Price</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">
            {events.length > 0
              ? `$${(events.reduce((s, e) => s + e.ticketPrice, 0) / events.length).toFixed(2)}`
              : '—'}
          </p>
        </div>
      </div>

      {/* Events table */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 bg-gray-900 border border-gray-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-400">No events yet. Create your first event!</p>
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-left">
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Venue</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">Date</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Seats</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {events.map(event => (
                  <>
                    <tr key={event.id} className="hover:bg-gray-800/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-indigo-400 text-xs">{event.code}</td>
                      <td className="px-4 py-3 font-medium text-white">{event.name}</td>
                      <td className="px-4 py-3 text-gray-400 hidden md:table-cell">{event.venue}</td>
                      <td className="px-4 py-3 text-gray-400 hidden lg:table-cell text-xs">
                        {new Date(event.dateTime).toLocaleDateString('en-US', {
                          month: 'short', day: 'numeric', year: 'numeric',
                        })}
                      </td>
                      <td className="px-4 py-3 text-emerald-400 font-medium">${event.ticketPrice.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <span className={event.seatsAvailable === 0 ? 'text-red-400' : 'text-gray-300'}>
                          {event.seatsAvailable}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setAddSeatsEventId(addSeatsEventId === event.id ? null : event.id)}
                            title="Add seats"
                            className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-900/30 rounded-lg transition-colors"
                          >
                            <PlusCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setModalEvent(event)}
                            title="Edit event"
                            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(event.id, event.name)}
                            title="Delete event"
                            className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-900/30 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {addSeatsEventId === event.id && (
                      <tr key={`${event.id}-seats`} className="bg-blue-900/10">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-blue-300">Add seats to <strong>{event.name}</strong>:</span>
                            <input
                              type="number"
                              value={seatsToAdd}
                              onChange={e => setSeatsToAdd(Number(e.target.value))}
                              min={1}
                              className="w-24 bg-gray-800 border border-gray-700 rounded-lg px-2 py-1 text-white text-sm focus:outline-none focus:border-blue-500"
                            />
                            <button
                              onClick={() => handleAddSeats(event.id)}
                              disabled={addingSeats}
                              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-3 py-1 rounded-lg text-sm transition-colors"
                            >
                              {addingSeats ? 'Adding…' : 'Add Seats'}
                            </button>
                            <button
                              onClick={() => setAddSeatsEventId(null)}
                              className="text-gray-500 hover:text-gray-300 text-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Event modal */}
      {modalEvent !== undefined && (
        <EventModal
          event={modalEvent}
          onClose={() => setModalEvent(undefined)}
          onSaved={fetchEvents}
        />
      )}
    </div>
  );
}
