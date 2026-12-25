namespace Andromeda.Api.DTOs.Dashboard
{
    public class DashboardStatsResponse
    {
        public string Period { get; set; } = "month";
        public string PeriodLabel { get; set; } = string.Empty;
        public string? ComparisonLabel { get; set; }
        public DateOnly ReferenceDate { get; set; }
        public DateOnly? RangeFrom { get; set; }
        public DateOnly? RangeTo { get; set; }
        public DateOnly? PreviousFrom { get; set; }
        public DateOnly? PreviousTo { get; set; }
        public bool IsPartialPeriod { get; set; }
        public int ElapsedDays { get; set; }
        public int TotalDaysInPeriod { get; set; }
        public int? AgencyId { get; set; }
        public string? AgencyName { get; set; }
        public string SeriesGranularity { get; set; } = "day";
        public DateTime GeneratedAtUtc { get; set; }

        public DashboardPeriodSummary Summary { get; set; } = new();
        public DashboardSnapshot MonthlySnapshot { get; set; } = new();
        public DashboardSnapshot AnnualSnapshot { get; set; } = new();
        public List<CategoryBreakdownItem> IncomeByCategory { get; set; } = new();
        public List<CategoryBreakdownItem> ExpensesByCategory { get; set; } = new();
        public List<PaymentMethodBreakdownItem> PaymentMethods { get; set; } = new();
        public DashboardCashInsights CashInsights { get; set; } = new();
        public List<TimeSeriesPoint> Series { get; set; } = new();
        public DashboardCommercialHealth CommercialHealth { get; set; } = new();
    }

    public class DashboardPeriodSummary
    {
        public decimal TotalIncome { get; set; }
        public decimal? PreviousTotalIncome { get; set; }
        public decimal? IncomeVariationPct { get; set; }

        public decimal TotalExpenses { get; set; }
        public decimal? PreviousTotalExpenses { get; set; }
        public decimal? ExpenseVariationPct { get; set; }

        public decimal NetResult { get; set; }
        public decimal? PreviousNetResult { get; set; }
        public decimal? NetResultVariationPct { get; set; }

        public decimal? NetMarginPct { get; set; }
        public decimal? PreviousNetMarginPct { get; set; }
        public decimal? NetMarginDeltaPts { get; set; }

        public decimal AverageIncomeTicket { get; set; }
        public decimal? PreviousAverageIncomeTicket { get; set; }
        public decimal? AverageIncomeTicketVariationPct { get; set; }

        public decimal AverageExpenseTicket { get; set; }

        public int IncomeTransactionCount { get; set; }
        public int ExpenseTransactionCount { get; set; }
        public int TotalTransactionCount { get; set; }
        public int? PreviousTotalTransactionCount { get; set; }
    }

    public class DashboardSnapshot
    {
        public string Label { get; set; } = string.Empty;
        public string ComparisonLabel { get; set; } = string.Empty;
        public decimal TotalIncome { get; set; }
        public decimal TotalExpenses { get; set; }
        public decimal NetResult { get; set; }
        public decimal? NetMarginPct { get; set; }
        public decimal? IncomeVariationPct { get; set; }
        public decimal? ExpenseVariationPct { get; set; }
        public decimal? NetResultVariationPct { get; set; }
        public decimal AverageIncomeTicket { get; set; }
        public int IncomeTransactionCount { get; set; }
        public int ExpenseTransactionCount { get; set; }
    }

    public class CategoryBreakdownItem
    {
        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public decimal Percentage { get; set; }
        public int TransactionCount { get; set; }
    }

    public class PaymentMethodBreakdownItem
    {
        public string Method { get; set; } = string.Empty;
        public string Label { get; set; } = string.Empty;
        public decimal IncomeAmount { get; set; }
        public decimal IncomePercentage { get; set; }
        public int IncomeCount { get; set; }
        public decimal ExpenseAmount { get; set; }
        public decimal ExpensePercentage { get; set; }
        public int ExpenseCount { get; set; }
    }

    public class DashboardCashInsights
    {
        public decimal AverageIncomePerCalendarDay { get; set; }
        public decimal AverageIncomePerActiveDay { get; set; }
        public decimal AverageExpensePerActiveDay { get; set; }
        public int ActiveDaysCount { get; set; }
        public int ActiveIncomeDaysCount { get; set; }
        public int ZeroActivityDaysCount { get; set; }
        public int CashRegistersCount { get; set; }
        public int OpenCashRegistersCount { get; set; }
        public int ClosedCashRegistersCount { get; set; }
        public DailyPerformancePoint? PeakDay { get; set; }
        public DailyPerformancePoint? SlowDay { get; set; }
        public List<DailyPerformancePoint> TopPeakDays { get; set; } = new();
        public List<DailyPerformancePoint> BottomSlowDays { get; set; } = new();
    }

    public class DailyPerformancePoint
    {
        public DateOnly Date { get; set; }
        public string Label { get; set; } = string.Empty;
        public decimal Income { get; set; }
        public decimal Expenses { get; set; }
        public decimal Net { get; set; }
        public int TransactionCount { get; set; }
    }

    public class TimeSeriesPoint
    {
        public string Key { get; set; } = string.Empty;
        public string Label { get; set; } = string.Empty;
        public string FullLabel { get; set; } = string.Empty;
        public decimal Income { get; set; }
        public decimal Expenses { get; set; }
        public decimal Net { get; set; }
        public int TransactionCount { get; set; }
        public bool IsPeak { get; set; }
        public bool IsSlow { get; set; }
    }

    public class DashboardCommercialHealth
    {
        public decimal TotalDiscountsInPeriod { get; set; }
        public int DiscountedPaymentsCount { get; set; }
        public decimal? DiscountRatePct { get; set; }

        public decimal PendingChargesAmount { get; set; }
        public int PendingChargesCount { get; set; }
        public decimal OverdueChargesAmount { get; set; }
        public int OverdueChargesCount { get; set; }
        public decimal? CollectionRatePct { get; set; }

        public int ActiveStudentsCount { get; set; }
        public int TotalStudentsCount { get; set; }
        public int NewStudentsInPeriod { get; set; }
        public int StudentsWithFitnessCertCount { get; set; }
        public int ActiveEnrollmentsCount { get; set; }
    }
}
