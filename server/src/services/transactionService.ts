import { db } from '../database';
import { generateId, now } from '../utils';
import type { Transaction } from '../types';

export interface CreateTransactionParams {
  booking_id?: string;
  user_id: string;
  user_name: string;
  room_id?: string;
  room_number?: string;
  type: 'booking' | 'refund' | 'quota_deduct' | 'self_pay' | 'overtime';
  amount: number;
  quota_amount: number;
  self_amount: number;
  description: string;
  transaction_date: string;
}

export function createTransaction(params: CreateTransactionParams): Transaction {
  const id = generateId();
  const timestamp = now();

  db.prepare(`
    INSERT INTO transactions
      (id, booking_id, user_id, user_name, room_id, room_number,
       type, amount, quota_amount, self_amount, description, transaction_date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.booking_id || null,
    params.user_id,
    params.user_name,
    params.room_id || null,
    params.room_number || null,
    params.type,
    params.amount,
    params.quota_amount,
    params.self_amount,
    params.description,
    params.transaction_date,
    timestamp
  );

  return db.prepare('SELECT * FROM transactions WHERE id = ?').get(id) as Transaction;
}

export function getTransactions(params?: {
  user_id?: string;
  type?: string;
  start_date?: string;
  end_date?: string;
  booking_id?: string;
}): Transaction[] {
  let sql = 'SELECT * FROM transactions WHERE 1=1';
  const paramsArr: any[] = [];

  if (params?.user_id) {
    sql += ' AND user_id = ?';
    paramsArr.push(params.user_id);
  }
  if (params?.type && params.type !== 'all') {
    sql += ' AND type = ?';
    paramsArr.push(params.type);
  }
  if (params?.start_date) {
    sql += ' AND transaction_date >= ?';
    paramsArr.push(params.start_date);
  }
  if (params?.end_date) {
    sql += ' AND transaction_date <= ?';
    paramsArr.push(params.end_date);
  }
  if (params?.booking_id) {
    sql += ' AND booking_id = ?';
    paramsArr.push(params.booking_id);
  }

  sql += ' ORDER BY created_at DESC';
  return db.prepare(sql).all(...paramsArr) as Transaction[];
}

export function getTransactionSummary(params?: {
  start_date?: string;
  end_date?: string;
  user_id?: string;
}) {
  const transactions = getTransactions(params);

  const summary = {
    total_count: transactions.length,
    total_amount: 0,
    total_quota_amount: 0,
    total_self_amount: 0,
    total_refund: 0,
    by_type: {} as Record<string, { count: number; amount: number }>
  };

  for (const t of transactions) {
    summary.total_amount += t.amount;
    summary.total_quota_amount += t.quota_amount;
    summary.total_self_amount += t.self_amount;

    if (t.type === 'refund') {
      summary.total_refund += Math.abs(t.amount);
    }

    if (!summary.by_type[t.type]) {
      summary.by_type[t.type] = { count: 0, amount: 0 };
    }
    summary.by_type[t.type].count++;
    summary.by_type[t.type].amount += t.amount;
  }

  return summary;
}
