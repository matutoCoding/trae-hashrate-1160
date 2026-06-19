export const roomTypeMap: Record<string, { label: string; color: string }> = {
  standard: { label: '标准间', color: 'tag-gray' },
  deluxe: { label: '豪华间', color: 'tag-blue' },
  suite: { label: '尊享套房', color: 'tag-orange' }
};

export const bookingStatusMap: Record<string, { label: string; color: string }> = {
  confirmed: { label: '已确认', color: 'tag-blue' },
  checked_in: { label: '入住中', color: 'tag-green' },
  checked_out: { label: '已退房', color: 'tag-gray' },
  cancelled: { label: '已取消', color: 'tag-red' }
};

export const paymentStatusMap: Record<string, { label: string; color: string }> = {
  unpaid: { label: '待支付', color: 'tag-red' },
  partial: { label: '部分支付', color: 'tag-orange' },
  paid: { label: '已支付', color: 'tag-green' }
};

export const paymentSourceMap: Record<string, { label: string; color: string }> = {
  quota: { label: '月卡支付', color: 'tag-green' },
  self: { label: '自费', color: 'tag-orange' },
  mixed: { label: '混合支付', color: 'tag-blue' }
};

export const vipLevelMap: Record<string, { label: string; color: string; emoji: string }> = {
  normal: { label: '普通会员', color: 'tag-gray', emoji: '👤' },
  silver: { label: '银卡会员', color: 'tag-blue', emoji: '🥈' },
  gold: { label: '金卡会员', color: 'tag-orange', emoji: '🥇' },
  platinum: { label: '铂金会员', color: 'tag-green', emoji: '💎' }
};

export const feedingTypeMap: Record<string, { label: string; emoji: string }> = {
  breakfast: { label: '早餐', emoji: '🌅' },
  lunch: { label: '午餐', emoji: '☀️' },
  dinner: { label: '晚餐', emoji: '🌙' },
  snack: { label: '加餐', emoji: '🍪' },
  water: { label: '换水', emoji: '💧' }
};

export const transactionTypeMap: Record<string, { label: string; color: string }> = {
  booking: { label: '预订订单', color: 'tag-blue' },
  refund: { label: '退款', color: 'tag-red' },
  quota_deduct: { label: '额度抵扣', color: 'tag-green' },
  self_pay: { label: '自费支付', color: 'tag-orange' },
  overtime: { label: '超时费', color: 'tag-gray' }
};

export const scheduleStatusMap: Record<string, { label: string; color: string }> = {
  available: { label: '可预订', color: 'tag-green' },
  booked: { label: '已预订', color: 'tag-orange' },
  occupied: { label: '入住中', color: 'tag-red' },
  maintenance: { label: '维护中', color: 'tag-gray' }
};

export function formatDate(date: string | Date, format = 'YYYY-MM-DD'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (format === 'YYYY-MM-DD') {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  if (format === 'MM-DD') {
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  if (format === 'YYYY-MM-DD HH:mm') {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return d.toISOString();
}

export function formatCNDate(dateStr: string): string {
  const d = new Date(dateStr);
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getMonth() + 1}月${d.getDate()}日 ${weekdays[d.getDay()]}`;
}

export function getWeekDates(startDate?: string): string[] {
  const dates: string[] = [];
  let start = startDate ? new Date(startDate) : new Date();
  start.setHours(0, 0, 0, 0);
  const day = start.getDay();
  start.setDate(start.getDate() - day);
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    dates.push(formatDate(d));
  }
  return dates;
}

export function getMonthDates(year?: number, month?: number): string[] {
  const now = new Date();
  const y = year ?? now.getFullYear();
  const m = month ?? now.getMonth();
  const dates: string[] = [];
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    dates.push(`${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return dates;
}

export function daysBetween(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)) + 1);
}

export function today(): string {
  return formatDate(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return formatDate(d);
}
