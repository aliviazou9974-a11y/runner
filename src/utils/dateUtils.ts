// src/utils/dateUtils.ts
import {
  format,
  addDays,
  startOfWeek,
  endOfWeek,
  differenceInWeeks,
  differenceInDays,
  parseISO,
  isToday,
  isBefore,
  isAfter,
} from "date-fns";

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "yyyy-MM-dd");
}

export function formatDisplayDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "EEE, MMM d");
}

export function formatFullDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "EEEE, MMMM d, yyyy");
}

export function getWeekDates(date: Date): Date[] {
  const start = startOfWeek(date, { weekStartsOn: 1 }); // Monday
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getWeeksUntil(targetDate: string): number {
  return differenceInWeeks(parseISO(targetDate), new Date());
}

export function getDaysUntil(targetDate: string): number {
  return differenceInDays(parseISO(targetDate), new Date());
}

export function isTodayDate(date: string): boolean {
  return isToday(parseISO(date));
}

export function isPastDate(date: string): boolean {
  return isBefore(parseISO(date), new Date()) && !isToday(parseISO(date));
}

export function isFutureDate(date: string): boolean {
  return isAfter(parseISO(date), new Date());
}

export function getWeekNumber(startDate: string, currentDate: string): number {
  return differenceInWeeks(parseISO(currentDate), parseISO(startDate)) + 1;
}
