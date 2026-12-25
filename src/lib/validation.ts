import type { ResultGrade } from '../types/academy';

// Synced verbatim with firebase-blueprint.json and firestore.rules
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const LIMITS = {
  idMax: 128,
  compositeIdMax: 200,
  emailMax: 200,
  nameMax: 120,
  phoneMax: 30,
  addressMax: 300,
  classNameMax: 80,
  roomMax: 40,
  titleMax: 140,
  descriptionMax: 1500,
  subjectMax: 60,
  answerMax: 2000,
  feedbackMax: 600,
  remarksMax: 300,
  urlMax: 500,
  rollNoMax: 32,
  invoiceNoMax: 40,
  termMax: 40,
  examNameMax: 80,
  arrayMax: 10,
} as const;

export function sanitizeId(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LIMITS.idMax);
  return cleaned || `id-${Date.now()}`;
}

export function makeShortId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}-${Date.now().toString(36)}-${rand}`);
}

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function isValidDate(value: string): boolean {
  return DATE_PATTERN.test(value);
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeGrade(obtained: number, max: number): ResultGrade {
  if (max <= 0) return 'F';
  const pct = (obtained / max) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 40) return 'D';
  return 'F';
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDisplayDate(iso: string): string {
  if (!iso || !DATE_PATTERN.test(iso)) return iso || '—';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function isValidHttpUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function toCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
