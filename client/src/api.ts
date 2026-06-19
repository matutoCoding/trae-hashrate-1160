import axios from 'axios';
import type {
  PetRoom, Booking, User, MonthlyQuota, Transaction, FeedingRecord,
  ApiResponse, RoomSchedule, ConflictInfo
} from './types';

const request = axios.create({
  baseURL: '/api',
  timeout: 15000
});

request.interceptors.response.use(
  res => res.data,
  err => {
    console.error('API请求错误:', err);
    return Promise.reject(err);
  }
);

export const roomApi = {
  list: (params?: { status?: string; room_type?: string }) =>
    request.get<any, ApiResponse<PetRoom[]>>('/rooms', { params }),
  detail: (id: string) =>
    request.get<any, ApiResponse<PetRoom>>(`/rooms/${id}`),
  create: (data: any) =>
    request.post<any, ApiResponse<PetRoom>>('/rooms', data),
  update: (id: string, data: any) =>
    request.put<any, ApiResponse<PetRoom>>(`/rooms/${id}`, data),
  remove: (id: string) =>
    request.delete<any, ApiResponse<void>>(`/rooms/${id}`),
  schedule: (id: string, start_date?: string, end_date?: string) =>
    request.get<any, ApiResponse<RoomSchedule>>(`/rooms/${id}/schedule`, { params: { start_date, end_date } }),
  allSchedule: (start_date?: string, end_date?: string) =>
    request.post<any, ApiResponse<RoomSchedule[]>>('/rooms/schedule/all', { start_date, end_date })
};

export const bookingApi = {
  list: (params?: any) =>
    request.get<any, ApiResponse<Booking[]>>('/bookings', { params }),
  detail: (id: string) =>
    request.get<any, ApiResponse<Booking>>(`/bookings/${id}`),
  create: (data: any) =>
    request.post<any, ApiResponse<Booking>>('/bookings', data),
  checkConflict: (data: { room_id: string; start_date: string; end_date: string; exclude_booking_id?: string }) =>
    request.post<any, ApiResponse<{ hasConflict: boolean; conflicts: ConflictInfo[] }>>('/bookings/check-conflict', data),
  cancel: (id: string, reason?: string) =>
    request.post<any, ApiResponse<void>>(`/bookings/${id}/cancel`, { reason }),
  checkIn: (id: string) =>
    request.post<any, ApiResponse<void>>(`/bookings/${id}/check-in`),
  checkOut: (id: string) =>
    request.post<any, ApiResponse<void>>(`/bookings/${id}/check-out`),
  pay: (id: string) =>
    request.post<any, ApiResponse<{ paidAmount: number }>>(`/bookings/${id}/pay`)
};

export const quotaApi = {
  userList: (params?: { vip_level?: string }) =>
    request.get<any, ApiResponse<User[]>>('/quota/users', { params }),
  createUser: (data: any) =>
    request.post<any, ApiResponse<User>>('/quota/users', data),
  updateUser: (id: string, data: any) =>
    request.put<any, ApiResponse<User>>(`/quota/users/${id}`, data),
  quotaList: (params?: { year?: number; month?: number }) =>
    request.get<any, ApiResponse<any[]>>('/quota/quotas', { params }),
  userQuota: (userId: string) =>
    request.get<any, ApiResponse<any>>(`/quota/users/${userId}/quota`),
  userQuotaDetail: (userId: string, params?: { year?: number; month?: number }) =>
    request.get<any, ApiResponse<MonthlyQuota>>(`/quota/users/${userId}/quota/detail`, { params }),
  resetQuotas: (params?: { year?: number; month?: number }) =>
    request.post<any, ApiResponse<{ updated: number }>>('/quota/quotas/reset', params)
};

export const transactionApi = {
  list: (params?: any) =>
    request.get<any, ApiResponse<Transaction[]>>('/transactions', { params }),
  summary: (params?: any) =>
    request.get<any, ApiResponse<any>>('/transactions/summary', { params })
};

export const feedingApi = {
  list: (params?: any) =>
    request.get<any, ApiResponse<FeedingRecord[]>>('/feeding', { params }),
  summary: (date?: string) =>
    request.get<any, ApiResponse<any>>('/feeding/summary/today', { params: { date } }),
  checkIn: (id: string, data: { operator: string; food_type?: string; food_amount?: string; notes?: string }) =>
    request.post<any, ApiResponse<void>>(`/feeding/${id}/check`, data)
};
