import api from './client';
import { Event, ApiResponse, CreateEventForm } from '../types';

export async function getEvents(): Promise<Event[]> {
  const res = await api.get<ApiResponse<Event[]>>('/events');
  return res.data.data;
}

export async function searchEvents(params: Record<string, string>): Promise<Event[]> {
  const res = await api.get<ApiResponse<Event[]>>('/events/search', { params });
  return res.data.data;
}

export async function createEvent(data: CreateEventForm): Promise<Event> {
  const res = await api.post<ApiResponse<Event>>('/events', data);
  return res.data.data;
}

export async function updateEvent(id: string, data: Partial<CreateEventForm>): Promise<Event> {
  const res = await api.put<ApiResponse<Event>>(`/events/${id}`, data);
  return res.data.data;
}

export async function deleteEvent(id: string): Promise<void> {
  await api.delete(`/events/${id}`);
}

export async function bookTickets(eventId: string, tickets: number) {
  const res = await api.post(`/events/${eventId}/book`, { tickets });
  return res.data.data;
}

export async function addSeats(eventId: string, seats: number): Promise<Event> {
  const res = await api.post<ApiResponse<Event>>(`/events/${eventId}/add-seats`, { seats });
  return res.data.data;
}
