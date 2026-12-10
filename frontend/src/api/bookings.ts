import api from './client';
import { Booking, ApiResponse } from '../types';

export async function getMyBookings(): Promise<Booking[]> {
  const res = await api.get<ApiResponse<Booking[]>>('/bookings/me');
  return res.data.data;
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  const res = await api.post<ApiResponse<Booking>>(`/bookings/${bookingId}/cancel`);
  return res.data.data;
}
