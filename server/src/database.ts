import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbDir = path.resolve(__dirname, '../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'pet_hotel.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS pet_rooms (
      id TEXT PRIMARY KEY,
      room_number TEXT UNIQUE NOT NULL,
      room_type TEXT NOT NULL DEFAULT 'standard',
      size TEXT,
      daily_price REAL NOT NULL DEFAULT 0,
      description TEXT,
      facilities TEXT,
      status TEXT NOT NULL DEFAULT 'available',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      wechat_id TEXT,
      avatar TEXT,
      vip_level TEXT NOT NULL DEFAULT 'normal',
      monthly_quota INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      pet_name TEXT NOT NULL,
      pet_type TEXT,
      pet_breed TEXT,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      days_count INTEGER NOT NULL,
      total_amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      self_paid_amount REAL NOT NULL DEFAULT 0,
      quota_used INTEGER NOT NULL DEFAULT 0,
      booking_status TEXT NOT NULL DEFAULT 'confirmed',
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      payment_source TEXT NOT NULL DEFAULT 'self',
      notes TEXT,
      cancelled_at TEXT,
      cancel_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (room_id) REFERENCES pet_rooms(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS monthly_quotas (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      total_quota INTEGER NOT NULL DEFAULT 0,
      used_quota INTEGER NOT NULL DEFAULT 0,
      remaining_quota INTEGER NOT NULL DEFAULT 0,
      reset_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(user_id, year, month)
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      booking_id TEXT,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      room_id TEXT,
      room_number TEXT,
      type TEXT NOT NULL,
      amount REAL NOT NULL DEFAULT 0,
      quota_amount REAL NOT NULL DEFAULT 0,
      self_amount REAL NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      transaction_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES bookings(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS feeding_records (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      room_id TEXT NOT NULL,
      room_number TEXT NOT NULL,
      user_id TEXT NOT NULL,
      pet_name TEXT NOT NULL,
      feeding_date TEXT NOT NULL,
      feeding_time TEXT NOT NULL,
      feeding_type TEXT NOT NULL,
      food_type TEXT,
      food_amount TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      operator TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES bookings(id)
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_room_date ON bookings(room_id, start_date, end_date, booking_status);
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id, transaction_date);
    CREATE INDEX IF NOT EXISTS idx_feeding_booking ON feeding_records(booking_id, feeding_date);
  `);

  console.log('数据库初始化完成');
}
