export type DashboardPeriod = "day" | "week" | "month" | "year" | "all";

export type SeriesGranularity = "hour" | "day" | "month" | "year";

export interface DashboardStatsFilter {
  period: DashboardPeriod;
  referenceDate?: string; // YYYY-MM-DD
  agencyId?: number | null;
}

export interface DashboardPeriodSummary {
  totalIncome: number;
  previousTotalIncome: number | null;
  incomeVariationPct: number | null;

  totalExpenses: number;
  previousTotalExpenses: number | null;
  expenseVariationPct: number | null;

  netResult: number;
  previousNetResult: number | null;
  netResultVariationPct: number | null;

  netMarginPct: number | null;
  previousNetMarginPct: number | null;
  netMarginDeltaPts: number | null;

  averageIncomeTicket: number;
  previousAverageIncomeTicket: number | null;
  averageIncomeTicketVariationPct: number | null;

  averageExpenseTicket: number;

  incomeTransactionCount: number;
  expenseTransactionCount: number;
  totalTransactionCount: number;
  previousTotalTransactionCount: number | null;
}

export interface DashboardSnapshot {
  label: string;
  comparisonLabel: string;
  totalIncome: number;
  totalExpenses: number;
  netResult: number;
  netMarginPct: number | null;
  incomeVariationPct: number | null;
  expenseVariationPct: number | null;
  netResultVariationPct: number | null;
  averageIncomeTicket: number;
  incomeTransactionCount: number;
  expenseTransactionCount: number;
}

export interface CategoryBreakdownItem {
  categoryId: number;
  categoryName: string;
  amount: number;
  percentage: number;
  transactionCount: number;
}

export interface PaymentMethodBreakdownItem {
  method: string;
  label: string;
  incomeAmount: number;
  incomePercentage: number;
  incomeCount: number;
  expenseAmount: number;
  expensePercentage: number;
  expenseCount: number;
}

export interface DailyPerformancePoint {
  date: string; // YYYY-MM-DD
  label: string;
  income: number;
  expenses: number;
  net: number;
  transactionCount: number;
}

export interface DashboardCashInsights {
  averageIncomePerCalendarDay: number;
  averageIncomePerActiveDay: number;
  averageExpensePerActiveDay: number;
  activeDaysCount: number;
  activeIncomeDaysCount: number;
  zeroActivityDaysCount: number;
  cashRegistersCount: number;
  openCashRegistersCount: number;
  closedCashRegistersCount: number;
  peakDay: DailyPerformancePoint | null;
  slowDay: DailyPerformancePoint | null;
  topPeakDays: DailyPerformancePoint[];
  bottomSlowDays: DailyPerformancePoint[];
}

export interface TimeSeriesPoint {
  key: string;
  label: string;
  fullLabel: string;
  income: number;
  expenses: number;
  net: number;
  transactionCount: number;
  isPeak: boolean;
  isSlow: boolean;
}

export interface DashboardCommercialHealth {
  totalDiscountsInPeriod: number;
  discountedPaymentsCount: number;
  discountRatePct: number | null;
  pendingChargesAmount: number;
  pendingChargesCount: number;
  overdueChargesAmount: number;
  overdueChargesCount: number;
  collectionRatePct: number | null;
  activeStudentsCount: number;
  totalStudentsCount: number;
  newStudentsInPeriod: number;
  studentsWithFitnessCertCount: number;
  activeEnrollmentsCount: number;
}

export interface DashboardStatsResponse {
  period: DashboardPeriod;
  periodLabel: string;
  comparisonLabel: string | null;
  referenceDate: string;
  rangeFrom: string | null;
  rangeTo: string | null;
  previousFrom: string | null;
  previousTo: string | null;
  isPartialPeriod: boolean;
  elapsedDays: number;
  totalDaysInPeriod: number;
  agencyId: number | null;
  agencyName: string | null;
  seriesGranularity: SeriesGranularity;
  generatedAtUtc: string;
  summary: DashboardPeriodSummary;
  monthlySnapshot: DashboardSnapshot;
  annualSnapshot: DashboardSnapshot;
  incomeByCategory: CategoryBreakdownItem[];
  expensesByCategory: CategoryBreakdownItem[];
  paymentMethods: PaymentMethodBreakdownItem[];
  cashInsights: DashboardCashInsights;
  series: TimeSeriesPoint[];
  commercialHealth: DashboardCommercialHealth;
}
