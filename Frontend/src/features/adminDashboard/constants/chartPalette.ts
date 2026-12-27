import type { DashboardPeriod } from "../types/adminDashboard";

export const PERIOD_OPTIONS: { value: DashboardPeriod; label: string }[] = [
  { value: "day", label: "Día" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
  { value: "year", label: "Año" },
  { value: "all", label: "Todo" },
];

export const INCOME_CHART_PALETTE = [
  "#631d82", // Plum primary (Andromeda)
  "#0d9488", // Teal
  "#8b5cf6", // Amethyst
  "#16a34a", // Emerald
  "#4f46e5", // Indigo
  "#d97706", // Amber
  "#0284c7", // Sky
  "#a855f7", // Violet
];

export const EXPENSE_CHART_PALETTE = [
  "#be123c", // Rose deep
  "#ea580c", // Orange
  "#631d82", // Plum primary
  "#d97706", // Amber
  "#64748b", // Slate
  "#e11d48", // Coral rose
  "#7c3aed", // Violet deep
  "#475569", // Slate dark
];

export const SERIES_COLORS = {
  income: "#15803d",
  incomeSoft: "#dcfce7",
  expense: "#dc2626",
  expenseSoft: "#fee2e2",
  netPositive: "#631d82",
  netNegative: "#be123c",
  peak: "#631d82",
  slow: "#d97706",
  avgLine: "#75239a",
  grid: "#edf0f5",
  axisText: "#6b7280",
};

export const MONTH_OPTIONS = [
  { value: 1, label: "Enero" },
  { value: 2, label: "Febrero" },
  { value: 3, label: "Marzo" },
  { value: 4, label: "Abril" },
  { value: 5, label: "Mayo" },
  { value: 6, label: "Junio" },
  { value: 7, label: "Julio" },
  { value: 8, label: "Agosto" },
  { value: 9, label: "Septiembre" },
  { value: 10, label: "Octubre" },
  { value: 11, label: "Noviembre" },
  { value: 12, label: "Diciembre" },
];
