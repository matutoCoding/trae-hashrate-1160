import { db } from '../database';
import { generateId, now } from '../utils';
import type { PetRoom } from '../types';

export interface CreateRoomParams {
  room_number: string;
  room_type: 'standard' | 'deluxe' | 'suite';
  size?: string;
  daily_price: number;
  description?: string;
  facilities?: string;
  status?: 'available' | 'maintenance' | 'disabled';
}

export function createRoom(params: CreateRoomParams): PetRoom {
  const existing = db.prepare('SELECT id FROM pet_rooms WHERE room_number = ?').get(params.room_number);
  if (existing) {
    throw new Error('房间号已存在');
  }

  const id = generateId();
  const timestamp = now();

  db.prepare(`
    INSERT INTO pet_rooms
      (id, room_number, room_type, size, daily_price, description, facilities, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.room_number,
    params.room_type,
    params.size || null,
    params.daily_price,
    params.description || null,
    params.facilities || null,
    params.status || 'available',
    timestamp,
    timestamp
  );

  return db.prepare('SELECT * FROM pet_rooms WHERE id = ?').get(id) as PetRoom;
}

export function updateRoom(id: string, params: Partial<CreateRoomParams>): PetRoom {
  const room = db.prepare('SELECT * FROM pet_rooms WHERE id = ?').get(id);
  if (!room) {
    throw new Error('宠物房不存在');
  }

  if (params.room_number) {
    const existing = db.prepare('SELECT id FROM pet_rooms WHERE room_number = ? AND id != ?').get(params.room_number, id);
    if (existing) {
      throw new Error('房间号已存在');
    }
  }

  const fields: string[] = [];
  const values: any[] = [];

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      fields.push(`${key} = ?`);
      values.push(value);
    }
  }

  fields.push('updated_at = ?');
  values.push(now());
  values.push(id);

  db.prepare(`UPDATE pet_rooms SET ${fields.join(', ')} WHERE id = ?`).run(...values);

  return db.prepare('SELECT * FROM pet_rooms WHERE id = ?').get(id) as PetRoom;
}

export function deleteRoom(id: string): { success: boolean } {
  const hasActiveBookings = db.prepare(`
    SELECT COUNT(*) as count FROM bookings
    WHERE room_id = ? AND booking_status IN ('confirmed', 'checked_in')
  `).get(id) as { count: number };

  if (hasActiveBookings.count > 0) {
    throw new Error('该房间存在有效预订，无法删除');
  }

  db.prepare('DELETE FROM pet_rooms WHERE id = ?').run(id);
  return { success: true };
}

export function getRoomList(params?: {
  status?: string;
  room_type?: string;
}): PetRoom[] {
  let sql = 'SELECT * FROM pet_rooms WHERE 1=1';
  const paramsArr: any[] = [];

  if (params?.status && params.status !== 'all') {
    sql += ' AND status = ?';
    paramsArr.push(params.status);
  }
  if (params?.room_type && params.room_type !== 'all') {
    sql += ' AND room_type = ?';
    paramsArr.push(params.room_type);
  }

  sql += ' ORDER BY room_number ASC';
  return db.prepare(sql).all(...paramsArr) as PetRoom[];
}

export function getRoomById(id: string): PetRoom | undefined {
  return db.prepare('SELECT * FROM pet_rooms WHERE id = ?').get(id) as PetRoom | undefined;
}

export function getRoomSchedule(roomId: string, startDate: string, endDate: string) {
  const room = getRoomById(roomId);
  if (!room) {
    throw new Error('宠物房不存在');
  }

  const bookings = db.prepare(`
    SELECT * FROM bookings
    WHERE room_id = ?
      AND booking_status IN ('confirmed', 'checked_in')
      AND start_date <= ?
      AND end_date >= ?
  `).all(roomId, endDate, startDate) as any[];

  const result: Array<{
    date: string;
    status: 'available' | 'booked' | 'occupied' | 'maintenance';
    booking?: any;
  }> = [];

  const start = new Date(startDate);
  const end = new Date(endDate);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    let status: 'available' | 'booked' | 'occupied' | 'maintenance' = 'available';
    let booking = undefined;

    if (room.status === 'maintenance' || room.status === 'disabled') {
      status = 'maintenance';
    } else {
      for (const b of bookings) {
        if (dateStr >= b.start_date && dateStr <= b.end_date) {
          status = b.booking_status === 'checked_in' ? 'occupied' : 'booked';
          booking = b;
          break;
        }
      }
    }

    result.push({ date: dateStr, status, booking });
  }

  return {
    room,
    schedule: result
  };
}

export function getAllRoomsSchedule(startDate: string, endDate: string) {
  const rooms = getRoomList();
  return rooms.map(room => getRoomSchedule(room.id, startDate, endDate));
}
