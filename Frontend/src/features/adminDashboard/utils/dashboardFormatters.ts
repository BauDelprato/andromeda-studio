import { BUSINESS_TIME_ZONE } from "@/utils/businessTime";
import type { DashboardPeriod } from "../types/adminDashboard";

const currencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

const currencyPreciseFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  notation: "compact",
  maximumFractionDigits: 1,
});

const percentFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const dateOnlyFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

export function formatCurrency(value: number, showDecimals = false): string {
  return showDecimals
    ? currencyPreciseFormatter.format(value)
    : currencyFormatter.format(value);
}

export function formatCompactCurrency(value: number): string {
  if (Math.abs(value) < 1000) {
    return currencyFormatter.format(value);
  }
  return compactCurrencyFormatter.format(value);
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return `${percentFormatter.format(value)}%`;
}

export function formatVariation(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Sin base";
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${percentFormatter.format(value)}%`;
}

export function formatPointsDelta(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${percentFormatter.format(value)} pp`;
}

export function formatShortDate(dateOnly: string | null | undefined): string {
  if (!dateOnly) return "—";
  const parsed = new Date(`${dateOnly.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? dateOnly : dateOnlyFormatter.format(parsed);
}

export function formatGeneratedTime(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: BUSINESS_TIME_ZONE,
  }).format(date);
}

export function getTodayBusinessDateString(): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: BUSINESS_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function parseDateOnly(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toDateOnlyString(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftReferenceDate(
  current: string,
  period: DashboardPeriod,
  direction: -1 | 1,
): string {
  const date = parseDateOnly(current);

  if (period === "day") {
    date.setUTCDate(date.getUTCDate() + direction);
    return toDateOnlyString(date);
  }

  if (period === "week") {
    date.setUTCDate(date.getUTCDate() + direction * 7);
    return toDateOnlyString(date);
  }

  if (period === "month") {
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + direction);
    const maxDay = new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
    ).getUTCDate();
    date.setUTCDate(Math.min(day, maxDay));
    return toDateOnlyString(date);
  }

  if (period === "year") {
    date.setUTCFullYear(date.getUTCFullYear() + direction);
    return toDateOnlyString(date);
  }

  return current;
}

export function isAtCurrentPeriod(referenceDate: string, period: DashboardPeriod): boolean {
  if (period === "all") return true;
  const today = getTodayBusinessDateString();

  if (period === "day") return referenceDate >= today;

  if (period === "year") {
    return referenceDate.slice(0, 4) >= today.slice(0, 4);
  }

  if (period === "month") {
    return referenceDate.slice(0, 7) >= today.slice(0, 7);
  }

  // week (ISO lunes-domingo)
  const ref = parseDateOnly(referenceDate);
  const now = parseDateOnly(today);
  const startOfWeek = (d: Date) => {
    const copy = new Date(d.getTime());
    const offset = (copy.getUTCDay() + 6) % 7;
    copy.setUTCDate(copy.getUTCDate() - offset);
    return copy.getTime();
  };
  return startOfWeek(ref) >= startOfWeek(now);
}
