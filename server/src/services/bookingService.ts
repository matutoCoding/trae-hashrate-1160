import { db } from '../database';
import { generateId, now, calculateDays, getDatesBetween } from '../utils';
import { checkRoomConflict } from './conflictService';
import { calculateQuotaUsage, deductQuota, refundQuota } from './quotaService';
import { createTransaction } from './transactionService';
import { generateFeedingRecords } from './feedingService';
import type { Booking } from '../types';

export interface CreateBookingParams {
  room_id: string;
  user_id: string;
  pet_name: string;
  pet_type?: string;
  pet_breed?: string;
  start_date: string;
  end_date: string;
  notes?: string;
}

export interface CreateBookingResult {
  success: boolean;
  booking?: Booking;
  message?: string;
  conflicts?: Array<any>;
}

export function createBooking(params: CreateBookingParams): CreateBookingResult {
  const conflictResult = checkRoomConflict(params.room_id, params.start_date, params.end_date);
  if (conflictResult.hasConflict) {
    return {
      success: false,
      message: '预订时段存在冲突',
      conflicts: conflictResult.conflicts
    };
  }

  const room = db.prepare('SELECT * FROM pet_rooms WHERE id = ?').get(params.room_id) as any;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(params.user_id) as any;

  if (!room) return { success: false, message: '宠物房不存在' };
  if (!user) return { success: false, message: '用户不存在' };
  if (room.status !== 'available') return { success: false, message: '宠物房当前不可用' };

  const daysCount = calculateDays(params.start_date, params.end_date);
  const dailyPrice = room.daily_price;
  const totalAmount = daysCount * dailyPrice;

  const quotaResult = calculateQuotaUsage(params.user_id, daysCount, dailyPrice, params.start_date);
  const paymentSource = quotaResult.selfPayDays === 0 ? 'quota' : (quotaResult.quotaUsed === 0 ? 'self' : 'mixed');

  const bookingId = generateId();
  const timestamp = now();

  db.prepare(`
    INSERT INTO bookings
      (id, room_id, user_id, user_name, pet_name, pet_type, pet_breed,
       start_date, end_date, days_count, total_amount, paid_amount, self_paid_amount,
       quota_used, booking_status, payment_status, payment_source, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, ?, ?)
  `).run(
    bookingId,
    params.room_id,
    params.user_id,
    user.name,
    params.pet_name,
    params.pet_type || null,
    params.pet_breed || null,
    params.start_date,
    params.end_date,
    daysCount,
    totalAmount,
    quotaResult.quotaAmount,
    quotaResult.selfPayAmount,
    quotaResult.quotaUsed,
    paymentSource === 'self' ? 'unpaid' : 'partial',
    paymentSource,
    params.notes || null,
    timestamp,
    timestamp
  );

  deductQuota(params.user_id, daysCount, params.start_date);

  createTransaction({
    booking_id: bookingId,
    user_id: params.user_id,
    user_name: user.name,
    room_id: params.room_id,
    room_number: room.room_number,
    type: 'booking',
    amount: totalAmount,
    quota_amount: quotaResult.quotaAmount,
    self_amount: quotaResult.selfPayAmount,
    description: `预订宠物房 ${room.room_number}，${params.start_date} 至 ${params.end_date}，共 ${daysCount} 天`,
    transaction_date: timestamp.split(' ')[0]
  });

  if (quotaResult.quotaAmount > 0) {
    createTransaction({
      booking_id: bookingId,
      user_id: params.user_id,
      user_name: user.name,
      room_id: params.room_id,
      room_number: room.room_number,
      type: 'quota_deduct',
      amount: quotaResult.quotaAmount,
      quota_amount: quotaResult.quotaAmount,
      self_amount: 0,
      description: `月卡额度抵扣 ${quotaResult.quotaUsed} 天`,
      transaction_date: timestamp.split(' ')[0]
    });
  }

  generateFeedingRecords(bookingId, params.room_id, room.room_number, params.user_id, params.pet_name, params.start_date, params.end_date);

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as Booking;

  return {
    success: true,
    booking: {
      ...booking,
      quota_used_details: quotaResult
    } as any
  };
}

export function cancelBooking(bookingId: string, reason?: string): { success: boolean; message?: string } {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as Booking | undefined;
  if (!booking) return { success: false, message: '预订不存在' };
  if (booking.booking_status === 'cancelled') return { success: false, message: '预订已取消' };

  const timestamp = now();

  if (booking.quota_used > 0) {
    refundQuota(booking.user_id, booking.quota_used, booking.start_date);
  }

  db.prepare(`
    UPDATE bookings
    SET booking_status = 'cancelled',
        cancelled_at = ?,
        cancel_reason = ?,
        payment_status = 'unpaid',
        updated_at = ?
    WHERE id = ?
  `).run(timestamp, reason || null, timestamp, bookingId);

  db.prepare('DELETE FROM feeding_records WHERE booking_id = ?').run(bookingId);

  if (booking.total_amount > 0) {
    const room = db.prepare('SELECT room_number FROM pet_rooms WHERE id = ?').get(booking.room_id) as { room_number: string };
    createTransaction({
      booking_id: bookingId,
      user_id: booking.user_id,
      user_name: booking.user_name,
      room_id: booking.room_id,
      room_number: room?.room_number,
      type: 'refund',
      amount: -booking.paid_amount,
      quota_amount: -booking.paid_amount,
      self_amount: -booking.self_paid_amount,
      description: `退订宠物房：${reason || '用户取消'}，返还额度 ${booking.quota_used} 天`,
      transaction_date: timestamp.split(' ')[0]
    });
  }

  return { success: true, message: '退订成功，时段已释放' };
}

export function updateBookingStatus(bookingId: string, status: 'checked_in' | 'checked_out'): { success: boolean; message?: string } {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as Booking | undefined;
  if (!booking) return { success: false, message: '预订不存在' };
  if (booking.booking_status === 'cancelled') return { success: false, message: '预订已取消' };

  db.prepare(`
    UPDATE bookings SET booking_status = ?, updated_at = ? WHERE id = ?
  `).run(status, now(), bookingId);

  return { success: true };
}

export function getBookingList(params?: {
  user_id?: string;
  room_id?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
}): Booking[] {
  let sql = 'SELECT * FROM bookings WHERE 1=1';
  const paramsArr: any[] = [];

  if (params?.user_id) {
    sql += ' AND user_id = ?';
    paramsArr.push(params.user_id);
  }
  if (params?.room_id) {
    sql += ' AND room_id = ?';
    paramsArr.push(params.room_id);
  }
  if (params?.status && params.status !== 'all') {
    sql += ' AND booking_status = ?';
    paramsArr.push(params.status);
  }
  if (params?.start_date) {
    sql += ' AND end_date >= ?';
    paramsArr.push(params.start_date);
  }
  if (params?.end_date) {
    sql += ' AND start_date <= ?';
    paramsArr.push(params.end_date);
  }

  sql += ' ORDER BY created_at DESC';
  return db.prepare(sql).all(...paramsArr) as Booking[];
}

export function getBookingById(bookingId: string): Booking | undefined {
  return db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as Booking | undefined;
}

export function paySelfAmount(bookingId: string): { success: boolean; message?: string; paidAmount?: number } {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as Booking | undefined;
  if (!booking) return { success: false, message: '预订不存在' };
  if (booking.payment_status === 'paid') return { success: false, message: '已支付完成' };
  if (booking.self_paid_amount <= 0) {
    db.prepare(`UPDATE bookings SET payment_status = 'paid', updated_at = ? WHERE id = ?`).run(now(), bookingId);
    return { success: true, paidAmount: 0 };
  }

  const unpaidAmount = booking.self_paid_amount;
  const timestamp = now();

  db.prepare(`
    UPDATE bookings
    SET paid_amount = paid_amount + ?,
        payment_status = 'paid',
        updated_at = ?
    WHERE id = ?
  `).run(unpaidAmount, timestamp, bookingId);

  const room = db.prepare('SELECT room_number FROM pet_rooms WHERE id = ?').get(booking.room_id) as { room_number: string };
  createTransaction({
    booking_id: bookingId,
    user_id: booking.user_id,
    user_name: booking.user_name,
    room_id: booking.room_id,
    room_number: room?.room_number,
    type: 'self_pay',
    amount: unpaidAmount,
    quota_amount: 0,
    self_amount: unpaidAmount,
    description: `自费部分支付：${unpaidAmount} 元`,
    transaction_date: timestamp.split(' ')[0]
  });

  return { success: true, paidAmount: unpaidAmount };
}
