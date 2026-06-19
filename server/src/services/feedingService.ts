import { db } from '../database';
import { generateId, now, getDatesBetween } from '../utils';
import type { FeedingRecord } from '../types';

export const FEEDING_SCHEDULE = [
  { type: 'breakfast', name: '早餐', time: '08:00' },
  { type: 'lunch', name: '午餐', time: '12:30' },
  { type: 'dinner', name: '晚餐', time: '18:00' },
  { type: 'water', name: '换水', time: '15:00' }
] as const;

export function generateFeedingRecords(
  bookingId: string,
  roomId: string,
  roomNumber: string,
  userId: string,
  petName: string,
  startDate: string,
  endDate: string
): number {
  const dates = getDatesBetween(startDate, endDate);
  const timestamp = now();
  let count = 0;

  const insertStmt = db.prepare(`
    INSERT INTO feeding_records
      (id, booking_id, room_id, room_number, user_id, pet_name,
       feeding_date, feeding_time, feeding_type, food_type, food_amount,
       status, operator, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, NULL, ?)
  `);

  const tx = db.transaction(() => {
    for (const date of dates) {
      for (const schedule of FEEDING_SCHEDULE) {
        insertStmt.run(
          generateId(),
          bookingId,
          roomId,
          roomNumber,
          userId,
          petName,
          date,
          schedule.time,
          schedule.type,
          null,
          null,
          timestamp
        );
        count++;
      }
    }
  });

  tx();
  return count;
}

export function getFeedingRecords(params?: {
  booking_id?: string;
  room_id?: string;
  feeding_date?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
}): FeedingRecord[] {
  let sql = 'SELECT * FROM feeding_records WHERE 1=1';
  const paramsArr: any[] = [];

  if (params?.booking_id) {
    sql += ' AND booking_id = ?';
    paramsArr.push(params.booking_id);
  }
  if (params?.room_id) {
    sql += ' AND room_id = ?';
    paramsArr.push(params.room_id);
  }
  if (params?.feeding_date) {
    sql += ' AND feeding_date = ?';
    paramsArr.push(params.feeding_date);
  }
  if (params?.start_date) {
    sql += ' AND feeding_date >= ?';
    paramsArr.push(params.start_date);
  }
  if (params?.end_date) {
    sql += ' AND feeding_date <= ?';
    paramsArr.push(params.end_date);
  }
  if (params?.status && params.status !== 'all') {
    sql += ' AND status = ?';
    paramsArr.push(params.status);
  }

  sql += ' ORDER BY feeding_date ASC, feeding_time ASC';
  return db.prepare(sql).all(...paramsArr) as FeedingRecord[];
}

export function checkInFeeding(
  recordId: string,
  operator: string,
  foodType?: string,
  foodAmount?: string,
  notes?: string
): { success: boolean; message?: string } {
  const record = db.prepare('SELECT * FROM feeding_records WHERE id = ?').get(recordId) as FeedingRecord | undefined;
  if (!record) return { success: false, message: '喂养记录不存在' };
  if (record.status === 'completed') return { success: false, message: '已打卡' };

  db.prepare(`
    UPDATE feeding_records
    SET status = 'completed',
        operator = ?,
        food_type = ?,
        food_amount = ?,
        notes = ?,
        created_at = created_at
    WHERE id = ?
  `).run(
    operator,
    foodType || null,
    foodAmount || null,
    notes || null,
    recordId
  );

  return { success: true, message: '打卡成功' };
}

export function getTodayFeedingSummary(date?: string) {
  const targetDate = date || new Date().toISOString().split('T')[0];
  const records = getFeedingRecords({ feeding_date: targetDate });

  const total = records.length;
  const completed = records.filter(r => r.status === 'completed').length;
  const pending = total - completed;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const byRoom: Record<string, { total: number; completed: number; pending: number }> = {};
  const byType: Record<string, { total: number; completed: number }> = {};

  for (const r of records) {
    if (!byRoom[r.room_number]) {
      byRoom[r.room_number] = { total: 0, completed: 0, pending: 0 };
    }
    byRoom[r.room_number].total++;
    if (r.status === 'completed') {
      byRoom[r.room_number].completed++;
    } else {
      byRoom[r.room_number].pending++;
    }

    if (!byType[r.feeding_type]) {
      byType[r.feeding_type] = { total: 0, completed: 0 };
    }
    byType[r.feeding_type].total++;
    if (r.status === 'completed') {
      byType[r.feeding_type].completed++;
    }
  }

  return {
    date: targetDate,
    total,
    completed,
    pending,
    completion_rate: completionRate,
    by_room: byRoom,
    by_type: byType,
    records
  };
}
