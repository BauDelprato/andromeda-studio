import {
  BUSINESS_TIME_ZONE,
  getBusinessDateTimeInputValue,
} from "@/utils/businessTime";

const cashDateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const cashLongDateFormatter = new Intl.DateTimeFormat("es-AR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: BUSINESS_TIME_ZONE,
});

export function formatCashDate(value: string) {
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(isDateOnly ? `${value}T00:00:00Z` : value);
  const formatter = isDateOnly
    ? cashDateFormatter
    : new Intl.DateTimeFormat("es-AR", {
        day: "numeric",
        month: "numeric",
        year: "numeric",
        timeZone: BUSINESS_TIME_ZONE,
      });
  return Number.isNaN(date.getTime()) ? "Sin definir" : formatter.format(date);
}

export function formatCashLongDate(value: Date) {
  return cashLongDateFormatter.format(value);
}

export function toLocalDateTimeInput(date: Date) {
  return getBusinessDateTimeInputValue(date);
}
