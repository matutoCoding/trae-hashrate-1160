import { db } from '../database';
import { isDateOverlap } from '../utils';
import type { Booking } from '../types';

export interface ConflictCheckResult {
  hasConflict: boolean;
  conflicts: Array<{
    booking_id: string;
    user_name: string;
    pet_name: string;
    start_date: string;
    end_date: string;
    booking_status: string;
  }>;
}

export function checkRoomConflict(
  roomId: string,
  startDate: string,
  endDate: string,
  excludeBookingId?: string
): ConflictCheckResult {
  const rows = db.prepare(`
    SELECT id, user_name, pet_name, start_date, end_date, booking_status
    FROM bookings
    WHERE room_id = ?
      AND booking_status IN ('confirmed', 'checked_in')
      ${excludeBookingId ? 'AND id != ?' : ''}
  `).all(
    excludeBookingId ? [roomId, excludeBookingId] : [roomId]
  ) as Array<Booking>;

  const conflicts = rows.filter(row =>
    isDateOverlap(startDate, endDate, row.start_date, row.end_date)
  ).map(row => ({
    booking_id: row.id,
    user_name: row.user_name,
    pet_name: row.pet_name,
    start_date: row.start_date,
    end_date: row.end_date,
    booking_status: row.booking_status
  }));

  return {
    hasConflict: conflicts.length > 0,
    conflicts
  };
}

export function getRoomBookings(roomId: string, monthStr?: string): Booking[] {
  let sql = `
    SELECT * FROM bookings
    WHERE room_id = ?
      AND booking_status IN ('confirmed', 'checked_in')
  `;
  const params: any[] = [roomId];

  if (monthStr) {
    sql += ` AND (
      substr(start_date, 1, 7) = ?
      OR substr(end_date, 1, 7) = ?
      OR (start_date <= ? AND end_date >= ?)
    )`;
    const monthStart = `${monthStr}-01`;
    const monthEnd = monthStr;
    params.push(monthStr, monthStr, monthEnd, monthStart);
  }

  sql += ' ORDER BY start_date ASC';
  return db.prepare(sql).all(...params) as Booking[];
}

export function isRoomAvailable(roomId: string, startDate: string, endDate: string): boolean {
  const room = db.prepare('SELECT status FROM pet_rooms WHERE id = ?').get(roomId) as { status: string } | undefined;
  if (!room || room.status !== 'available') {
    return false;
  }
  const result = checkRoomConflict(roomId, startDate, endDate);
  return !result.hasConflict;
}

export function getRoomDailyStatus(roomId: string, date: string): {
  status: 'available' | 'booked' | 'occupied' | 'maintenance';
  booking?: Booking;
} {
  const room = db.prepare('SELECT status FROM pet_rooms WHERE id = ?').get(roomId) as { status: string } | undefined;
  if (!room) return { status: 'available' };
  if (room.status === 'maintenance') return { status: 'maintenance' };
  if (room.status === 'disabled') return { status: 'maintenance' };

  const booking = db.prepare(`
    SELECT * FROM bookings
    WHERE room_id = ?
      AND booking_status IN ('confirmed', 'checked_in')
      AND start_date <= ?
      AND end_date >= ?
  `).get(roomId, date, date) as Booking | undefined;

  if (booking) {
    return {
      status: booking.booking_status === 'checked_in' ? 'occupied' : 'booked',
      booking
    };
  }

  return { status: 'available' };
}
