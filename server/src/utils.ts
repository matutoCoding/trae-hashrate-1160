import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';

export function generateId(): string {
  return uuidv4();
}

export function now(): string {
  return dayjs().format('YYYY-MM-DD HH:mm:ss');
}

export function today(): string {
  return dayjs().format('YYYY-MM-DD');
}

export function calculateDays(startDate: string, endDate: string): number {
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  return Math.max(1, end.diff(start, 'day') + 1);
}

export function getDatesBetween(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  let current = start;
  while (current.isBefore(end) || current.isSame(end, 'day')) {
    dates.push(current.format('YYYY-MM-DD'));
    current = current.add(1, 'day');
  }
  return dates;
}

export function isDateOverlap(
  start1: string, end1: string,
  start2: string, end2: string
): boolean {
  const s1 = dayjs(start1).startOf('day');
  const e1 = dayjs(end1).endOf('day');
  const s2 = dayjs(start2).startOf('day');
  const e2 = dayjs(end2).endOf('day');
  return s1.isBefore(e2) && s2.isBefore(e1);
}

export function getYearMonth(dateStr: string): { year: number; month: number } {
  const d = dayjs(dateStr);
  return { year: d.year(), month: d.month() + 1 };
}

export function getCurrentYearMonth(): { year: number; month: number } {
  const d = dayjs();
  return { year: d.year(), month: d.month() + 1 };
}
