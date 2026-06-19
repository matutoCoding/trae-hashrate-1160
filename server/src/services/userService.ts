import { db } from '../database';
import { generateId, now } from '../utils';
import { getOrCreateMonthlyQuota } from './quotaService';
import type { User } from '../types';

export interface CreateUserParams {
  name: string;
  phone?: string;
  wechat_id?: string;
  avatar?: string;
  vip_level?: 'normal' | 'silver' | 'gold' | 'platinum';
  monthly_quota?: number;
}

export function createUser(params: CreateUserParams): User {
  const id = generateId();
  const timestamp = now();

  const monthlyQuotaMap: Record<string, number> = {
    normal: 0,
    silver: 3,
    gold: 7,
    platinum: 15
  };

  const vipLevel = params.vip_level || 'normal';
  const monthlyQuota = params.monthly_quota ?? monthlyQuotaMap[vipLevel] ?? 0;

  db.prepare(`
    INSERT INTO users
      (id, name, phone, wechat_id, avatar, vip_level, monthly_quota, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.name,
    params.phone || null,
    params.wechat_id || null,
    params.avatar || null,
    vipLevel,
    monthlyQuota,
    timestamp,
    timestamp
  );

  getOrCreateMonthlyQuota(id);

  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User;
}

export function updateUser(id: string, params: Partial<CreateUserParams>): User {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) {
    throw new Error('用户不存在');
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

  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);

  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User;
}

export function getUserList(params?: { vip_level?: string }): User[] {
  let sql = 'SELECT * FROM users WHERE 1=1';
  const paramsArr: any[] = [];

  if (params?.vip_level && params.vip_level !== 'all') {
    sql += ' AND vip_level = ?';
    paramsArr.push(params.vip_level);
  }

  sql += ' ORDER BY created_at DESC';
  return db.prepare(sql).all(...paramsArr) as User[];
}

export function getUserById(id: string): User | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
}
