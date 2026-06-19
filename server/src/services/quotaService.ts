import { db } from '../database';
import { generateId, now, getCurrentYearMonth, getYearMonth, today } from '../utils';
import type { MonthlyQuota, User } from '../types';

export interface QuotaUseResult {
  success: boolean;
  quotaUsed: number;
  selfPayDays: number;
  quotaAmount: number;
  selfPayAmount: number;
  remainingQuota: number;
  message?: string;
}

export function getOrCreateMonthlyQuota(userId: string, year?: number, month?: number): MonthlyQuota {
  const { year: y, month: m } = (year && month) ? { year, month } : getCurrentYearMonth();
  const user = db.prepare('SELECT monthly_quota, name FROM users WHERE id = ?').get(userId) as (User & { name: string }) | undefined;

  if (!user) {
    throw new Error('用户不存在');
  }

  let quota = db.prepare(`
    SELECT * FROM monthly_quotas
    WHERE user_id = ? AND year = ? AND month = ?
  `).get(userId, y, m) as MonthlyQuota | undefined;

  if (!quota) {
    const id = generateId();
    const timestamp = now();
    db.prepare(`
      INSERT INTO monthly_quotas
        (id, user_id, year, month, total_quota, used_quota, remaining_quota, reset_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    `).run(id, userId, y, m, user.monthly_quota, user.monthly_quota, timestamp, timestamp, timestamp);

    quota = db.prepare('SELECT * FROM monthly_quotas WHERE id = ?').get(id) as MonthlyQuota;
  }

  return quota;
}

export function calculateQuotaUsage(
  userId: string,
  daysCount: number,
  dailyPrice: number,
  dateStr?: string
): QuotaUseResult {
  const { year, month } = dateStr ? getYearMonth(dateStr) : getCurrentYearMonth();
  const quota = getOrCreateMonthlyQuota(userId, year, month);
  const remainingDays = quota.remaining_quota;

  if (remainingDays >= daysCount) {
    return {
      success: true,
      quotaUsed: daysCount,
      selfPayDays: 0,
      quotaAmount: daysCount * dailyPrice,
      selfPayAmount: 0,
      remainingQuota: remainingDays - daysCount
    };
  } else {
    const quotaUsed = remainingDays;
    const selfPayDays = daysCount - remainingDays;
    return {
      success: true,
      quotaUsed,
      selfPayDays,
      quotaAmount: quotaUsed * dailyPrice,
      selfPayAmount: selfPayDays * dailyPrice,
      remainingQuota: 0
    };
  }
}

export function deductQuota(
  userId: string,
  daysCount: number,
  dateStr?: string
): { remainingQuota: number; quotaUsed: number } {
  const { year, month } = dateStr ? getYearMonth(dateStr) : getCurrentYearMonth();
  const quota = getOrCreateMonthlyQuota(userId, year, month);

  const actualDeduct = Math.min(daysCount, quota.remaining_quota);
  const newUsed = quota.used_quota + actualDeduct;
  const newRemaining = quota.total_quota - newUsed;

  db.prepare(`
    UPDATE monthly_quotas
    SET used_quota = ?, remaining_quota = ?, updated_at = ?
    WHERE id = ?
  `).run(newUsed, newRemaining, now(), quota.id);

  return {
    remainingQuota: newRemaining,
    quotaUsed: actualDeduct
  };
}

export function refundQuota(userId: string, daysCount: number, dateStr?: string): number {
  const { year, month } = dateStr ? getYearMonth(dateStr) : getCurrentYearMonth();
  const quota = db.prepare(`
    SELECT * FROM monthly_quotas
    WHERE user_id = ? AND year = ? AND month = ?
  `).get(userId, year, month) as MonthlyQuota | undefined;

  if (!quota) {
    return 0;
  }

  const actualRefund = Math.min(daysCount, quota.used_quota);
  const newUsed = quota.used_quota - actualRefund;
  const newRemaining = quota.total_quota - newUsed;

  db.prepare(`
    UPDATE monthly_quotas
    SET used_quota = ?, remaining_quota = ?, updated_at = ?
    WHERE id = ?
  `).run(newUsed, newRemaining, now(), quota.id);

  return actualRefund;
}

export function resetMonthlyQuotas(year?: number, month?: number): { updated: number; users: Array<{ userId: string; quota: number }> } {
  const { year: y, month: m } = (year && month) ? { year, month } : getCurrentYearMonth();
  const timestamp = now();

  const users = db.prepare(`
    SELECT id, monthly_quota FROM users
    WHERE monthly_quota > 0
  `).all() as Array<{ id: string; monthly_quota: number }>;

  const updatedUsers: Array<{ userId: string; quota: number }> = [];
  let updated = 0;

  const upsertStmt = db.prepare(`
    INSERT INTO monthly_quotas
      (id, user_id, year, month, total_quota, used_quota, remaining_quota, reset_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    ON CONFLICT(user_id, year, month) DO UPDATE SET
      total_quota = excluded.total_quota,
      used_quota = 0,
      remaining_quota = excluded.total_quota,
      reset_at = excluded.reset_at,
      updated_at = excluded.updated_at
  `);

  const tx = db.transaction((userList: typeof users) => {
    for (const user of userList) {
      upsertStmt.run(
        generateId(),
        user.id,
        y,
        m,
        user.monthly_quota,
        user.monthly_quota,
        timestamp,
        timestamp,
        timestamp
      );
      updated++;
      updatedUsers.push({ userId: user.id, quota: user.monthly_quota });
    }
  });

  tx(users);

  return { updated, users: updatedUsers };
}

export function getUserQuotaSummary(userId: string) {
  const { year, month } = getCurrentYearMonth();
  const quota = getOrCreateMonthlyQuota(userId, year, month);
  const user = db.prepare('SELECT name, monthly_quota, vip_level FROM users WHERE id = ?').get(userId) as { name: string; monthly_quota: number; vip_level: string };

  return {
    user_id: userId,
    user_name: user.name,
    vip_level: user.vip_level,
    year,
    month,
    total_quota: quota.total_quota,
    used_quota: quota.used_quota,
    remaining_quota: quota.remaining_quota,
    base_monthly_quota: user.monthly_quota,
    reset_at: quota.reset_at
  };
}

export function getAllUsersQuotaSummary(year?: number, month?: number) {
  const { year: y, month: m } = (year && month) ? { year, month } : getCurrentYearMonth();
  const users = db.prepare('SELECT id, name, vip_level, monthly_quota FROM users ORDER BY created_at DESC').all() as Array<User>;

  return users.map(u => {
    try {
      const quota = getOrCreateMonthlyQuota(u.id, y, m);
      return {
        user_id: u.id,
        user_name: u.name,
        vip_level: u.vip_level,
        year: y,
        month: m,
        total_quota: quota.total_quota,
        used_quota: quota.used_quota,
        remaining_quota: quota.remaining_quota,
        base_monthly_quota: u.monthly_quota
      };
    } catch {
      return {
        user_id: u.id,
        user_name: u.name,
        vip_level: u.vip_level,
        year: y,
        month: m,
        total_quota: u.monthly_quota,
        used_quota: 0,
        remaining_quota: u.monthly_quota,
        base_monthly_quota: u.monthly_quota
      };
    }
  });
}
