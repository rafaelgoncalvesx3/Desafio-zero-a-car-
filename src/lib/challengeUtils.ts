import type { CheckInPost } from './types';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + days);
  return formatDateKey(dt);
}

export function getChallengeDayNumber(startDate: string, durationDays: number, refDateKey?: string): number {
  const start = parseDateKey(startDate);
  const ref = parseDateKey(refDateKey || getTodayDateKey());
  const diffMs = ref.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(durationDays, diffDays));
}

export function hasChallengeStarted(startDate: string): boolean {
  const start = parseDateKey(startDate);
  const today = parseDateKey(getTodayDateKey());
  return today.getTime() >= start.getTime();
}

export function getRawDayOffset(startDate: string): number {
  const start = parseDateKey(startDate);
  const today = parseDateKey(getTodayDateKey());
  return Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

export function formatShortDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
}

export function formatRelativeTime(timestampMs?: number): string {
  if (!timestampMs) return 'agora';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'agora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'ontem';
  if (diffDay < 30) return `${diffDay} d`;
  return new Date(timestampMs).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  const values = new Uint32Array(6);
  crypto.getRandomValues(values);
  for (let i = 0; i < 6; i++) {
    result += alphabet[values[i] % alphabet.length];
  }
  return result;
}

export function generateSlugId(prefix: string): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export function computeMemberStats(posts: CheckInPost[]): {
  cleanDays: number;
  resistedDays: number;
  slippedDays: number;
  currentStreak: number;
  bestStreak: number;
  totalCheckIns: number;
  lastCheckInDate: string;
} {
  const byDay = new Map<number, CheckInPost>();
  for (const post of posts) {
    byDay.set(post.dayNumber, post);
  }

  let cleanDays = 0;
  let resistedDays = 0;
  let slippedDays = 0;
  let lastCheckInDate = '';

  const sortedDays = Array.from(byDay.keys()).sort((a, b) => a - b);

  for (const day of sortedDays) {
    const p = byDay.get(day)!;
    if (p.status === 'clean') {
      cleanDays += 1;
    } else if (p.status === 'resisted') {
      resistedDays += 1;
      cleanDays += 1; // Resisted a craving still counts as a sugar-free day!
    } else {
      slippedDays += 1;
    }
    if (!lastCheckInDate || p.dateKey > lastCheckInDate) {
      lastCheckInDate = p.dateKey;
    }
  }

  // Compute streaks across consecutive sugar-free day numbers
  let bestStreak = 0;
  let running = 0;
  let prevDay = -99;
  for (const day of sortedDays) {
    const p = byDay.get(day)!;
    if (p.status === 'clean' || p.status === 'resisted') {
      if (day === prevDay + 1) {
        running += 1;
      } else {
        running = 1;
      }
      if (running > bestStreak) bestStreak = running;
      prevDay = day;
    } else {
      running = 0;
      prevDay = -99;
    }
  }

  // Current streak walks backwards from the latest checked-in day
  let currentStreak = 0;
  if (sortedDays.length > 0) {
    const latestDay = sortedDays[sortedDays.length - 1];
    const latestPost = byDay.get(latestDay)!;
    if (latestPost.status === 'clean' || latestPost.status === 'resisted') {
      let cursor = latestDay;
      while (byDay.has(cursor)) {
        const entry = byDay.get(cursor)!;
        if (entry.status === 'clean' || entry.status === 'resisted') {
          currentStreak += 1;
          cursor -= 1;
        } else {
          break;
        }
      }
    }
  }

  return {
    cleanDays: Math.min(90, cleanDays),
    resistedDays: Math.min(90, resistedDays),
    slippedDays: Math.min(90, slippedDays),
    currentStreak: Math.min(90, currentStreak),
    bestStreak: Math.min(90, bestStreak),
    totalCheckIns: Math.min(90, byDay.size),
    lastCheckInDate,
  };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Z';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
