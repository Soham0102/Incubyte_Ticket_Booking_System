import api from './client';
import { AuthResponse, ApiResponse } from '../types';

export async function register(name: string, email: string, password: string): Promise<AuthResponse> {
  const res = await api.post<ApiResponse<AuthResponse>>('/auth/register', { name, email, password });
  return res.data.data;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const res = await api.post<ApiResponse<AuthResponse>>('/auth/login', { email, password });
  return res.data.data;
}
