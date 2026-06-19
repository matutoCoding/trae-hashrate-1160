export interface PetRoom {
  id: string;
  room_number: string;
  room_type: 'standard' | 'deluxe' | 'suite';
  size: string;
  daily_price: number;
  description: string;
  facilities: string;
  status: 'available' | 'maintenance' | 'disabled';
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  room_id: string;
  user_id: string;
  user_name: string;
  pet_name: string;
  pet_type: string;
  pet_breed: string;
  start_date: string;
  end_date: string;
  days_count: number;
  total_amount: number;
  paid_amount: number;
  self_paid_amount: number;
  quota_used: number;
  booking_status: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
  payment_status: 'unpaid' | 'partial' | 'paid';
  payment_source: 'quota' | 'self' | 'mixed';
  notes: string;
  cancelled_at?: string;
  cancel_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  wechat_id?: string;
  avatar?: string;
  vip_level: 'normal' | 'silver' | 'gold' | 'platinum';
  monthly_quota: number;
  created_at: string;
  updated_at: string;
}

export interface MonthlyQuota {
  id: string;
  user_id: string;
  year: number;
  month: number;
  total_quota: number;
  used_quota: number;
  remaining_quota: number;
  reset_at: string;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  booking_id: string;
  user_id: string;
  user_name: string;
  room_id: string;
  room_number: string;
  type: 'booking' | 'refund' | 'quota_deduct' | 'self_pay' | 'overtime';
  amount: number;
  quota_amount: number;
  self_amount: number;
  description: string;
  transaction_date: string;
  created_at: string;
}

export interface FeedingRecord {
  id: string;
  booking_id: string;
  room_id: string;
  room_number: string;
  user_id: string;
  pet_name: string;
  feeding_date: string;
  feeding_time: string;
  feeding_type: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'water';
  food_type: string;
  food_amount: string;
  status: 'pending' | 'completed';
  operator: string;
  notes: string;
  created_at: string;
}

export interface RoomSchedule {
  date: string;
  room_id: string;
  booking_id?: string;
  status: 'available' | 'booked' | 'occupied' | 'maintenance';
}
