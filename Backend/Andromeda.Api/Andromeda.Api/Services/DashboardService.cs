using System.Globalization;
using Andromeda.Api.Data;
using Andromeda.Api.DTOs.Dashboard;
using Andromeda.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Andromeda.Api.Services
{
    public class DashboardService
    {
        private static readonly CultureInfo SpanishAr = CultureInfo.GetCultureInfo("es-AR");

        private static readonly HashSet<string> ValidPeriods = new(StringComparer.OrdinalIgnoreCase)
        {
            "day",
            "week",
            "month",
            "year",
            "all"
        };

        private readonly ApplicationDbContext _context;
        private readonly BusinessTimeService _businessTime;

        public DashboardService(
            ApplicationDbContext context,
            BusinessTimeService businessTime)
        {
            _context = context;
            _businessTime = businessTime;
        }

        public async Task<DashboardStatsResponse> GetStatsAsync(
            DashboardStatsFilter filter,
            CancellationToken cancellationToken = default)
        {
            var period = NormalizePeriod(filter.Period);
            var today = _businessTime.GetCurrentBusinessDate();
            var referenceDate = filter.ReferenceDate ?? today;

            string? agencyName = null;
            if (filter.AgencyId.HasValue)
            {
                agencyName = await _context.Agencies
                    .AsNoTracking()
                    .Where(a => a.Id == filter.AgencyId.Value)
                    .Select(a => a.Name)
                    .FirstOrDefaultAsync(cancellationToken);

                if (agencyName == null)
                {
                    throw new InvalidOperationException("La sucursal indicada no existe.");
                }
            }

            var bounds = ResolvePeriodBounds(period, referenceDate, today);

            // Rango de carga de transacciones: cubre período actual, período anterior y
            // los snapshots mensual/anual del referenceDate en una sola consulta eficiente.
            var snapshotYearStart = new DateOnly(referenceDate.Year - 1, 1, 1);
            var snapshotYearEnd = new DateOnly(referenceDate.Year, 12, 31);

            IQueryable<Transaction> txQuery = _context.Transactions
                .AsNoTracking()
                .Include(t => t.Category)
                .Include(t => t.CashRegister);

            if (filter.AgencyId.HasValue)
            {
                txQuery = txQuery.Where(t => t.CashRegister.AgencyId == filter.AgencyId.Value);
            }

            if (period != "all")
            {
                var queryStart = MinDate(bounds.PreviousFrom!.Value, bounds.RangeFrom!.Value, snapshotYearStart);
                var queryEnd = MaxDate(bounds.PreviousTo!.Value, bounds.RangeTo!.Value, snapshotYearEnd);
                var (fromUtc, toUtcExclusive) = _businessTime.GetUtcRangeForBusinessDates(queryStart, queryEnd);

                txQuery = txQuery.Where(t => t.CreatedAt >= fromUtc && t.CreatedAt < toUtcExclusive);
            }

            var rawTransactions = await txQuery
                .Select(t => new TxProjection(
                    t.Id,
                    t.Amount,
                    t.Type,
                    t.Method,
                    t.CategoryId,
                    t.Category.Name,
                    t.PaymentId,
                    t.CreatedAt))
                .ToListAsync(cancellationToken);

            var projected = rawTransactions
                .Select(t =>
                {
                    var localDt = _businessTime.GetBusinessLocalDateTime(t.CreatedAt);
                    return new EnrichedTx(
                        t.Id,
                        t.Amount,
                        t.Type,
                        t.Method,
                        t.CategoryId,
                        t.CategoryName,
                        t.PaymentId,
                        localDt,
                        DateOnly.FromDateTime(localDt));
                })
                .ToList();

            DateOnly? effectiveRangeFrom = bounds.RangeFrom;
            DateOnly? effectiveRangeTo = bounds.RangeTo;

            if (period == "all")
            {
                if (projected.Count > 0)
                {
                    effectiveRangeFrom = projected.Min(t => t.BusinessDate);
                    var maxTxDate = projected.Max(t => t.BusinessDate);
                    effectiveRangeTo = maxTxDate > today ? maxTxDate : today;
                }
                else
                {
                    effectiveRangeFrom = today;
                    effectiveRangeTo = today;
                }
            }

            var currentTxs = period == "all"
                ? projected
                : projected
                    .Where(t => t.BusinessDate >= bounds.RangeFrom!.Value && t.BusinessDate <= bounds.RangeTo!.Value)
                    .ToList();

            var previousTxs = period == "all"
                ? null
                : projected
                    .Where(t => t.BusinessDate >= bounds.PreviousFrom!.Value && t.BusinessDate <= bounds.PreviousTo!.Value)
                    .ToList();

            var (elapsedDays, totalDays, isPartialPeriod) = ComputeDayCounts(
                period,
                effectiveRangeFrom!.Value,
                effectiveRangeTo!.Value,
                today);

            var summary = BuildSummary(currentTxs, previousTxs);
            var monthlySnapshot = BuildMonthlySnapshot(projected, referenceDate);
            var annualSnapshot = BuildAnnualSnapshot(projected, referenceDate);
            var incomeByCategory = BuildCategoryBreakdown(currentTxs, TransactionType.Income);
            var expensesByCategory = BuildCategoryBreakdown(currentTxs, TransactionType.Expense);
            var paymentMethods = BuildPaymentMethodBreakdown(currentTxs);

            var registerStats = await GetCashRegisterStatsAsync(
                filter.AgencyId,
                period == "all" ? null : effectiveRangeFrom,
                period == "all" ? null : effectiveRangeTo,
                cancellationToken);

            var dailyPoints = BuildDailyPoints(currentTxs);
            var cashInsights = BuildCashInsights(
                summary,
                dailyPoints,
                elapsedDays,
                registerStats);

            var (series, seriesGranularity) = BuildSeries(
                period,
                currentTxs,
                effectiveRangeFrom.Value,
                effectiveRangeTo.Value,
                cashInsights.PeakDay?.Date,
                cashInsights.SlowDay?.Date);

            var commercialHealth = await BuildCommercialHealthAsync(
                currentTxs,
                summary.TotalIncome,
                period == "all" ? null : effectiveRangeFrom,
                period == "all" ? null : effectiveRangeTo,
                cancellationToken);

            return new DashboardStatsResponse
            {
                Period = period,
                PeriodLabel = bounds.PeriodLabel,
                ComparisonLabel = bounds.ComparisonLabel,
                ReferenceDate = referenceDate,
                RangeFrom = effectiveRangeFrom,
                RangeTo = effectiveRangeTo,
                PreviousFrom = bounds.PreviousFrom,
                PreviousTo = bounds.PreviousTo,
                IsPartialPeriod = isPartialPeriod,
                ElapsedDays = elapsedDays,
                TotalDaysInPeriod = totalDays,
                AgencyId = filter.AgencyId,
                AgencyName = agencyName,
                SeriesGranularity = seriesGranularity,
                GeneratedAtUtc = _businessTime.GetUtcNow().UtcDateTime,
                Summary = summary,
                MonthlySnapshot = monthlySnapshot,
                AnnualSnapshot = annualSnapshot,
                IncomeByCategory = incomeByCategory,
                ExpensesByCategory = expensesByCategory,
                PaymentMethods = paymentMethods,
                CashInsights = cashInsights,
                Series = series,
                CommercialHealth = commercialHealth
            };
        }

        private static string NormalizePeriod(string? period)
        {
            var normalized = (period ?? "month").Trim().ToLowerInvariant();
            if (!ValidPeriods.Contains(normalized))
            {
                throw new InvalidOperationException(
                    "El período indicado no es válido. Valores permitidos: day, week, month, year, all.");
            }

            return normalized;
        }

        private static PeriodBounds ResolvePeriodBounds(string period, DateOnly referenceDate, DateOnly today)
        {
            switch (period)
            {
                case "day":
                {
                    var prevDay = referenceDate.AddDays(-1);
                    return new PeriodBounds(
                        referenceDate,
                        referenceDate,
                        prevDay,
                        prevDay,
                        Capitalize(referenceDate.ToString("dddd d 'de' MMMM 'de' yyyy", SpanishAr)),
                        $"vs. {prevDay.ToString("dd/MM/yyyy", SpanishAr)}");
                }
                case "week":
                {
                    // Semana ISO (lunes a domingo)
                    var daysSinceMonday = ((int)referenceDate.DayOfWeek + 6) % 7;
                    var weekStart = referenceDate.AddDays(-daysSinceMonday);
                    var weekEnd = weekStart.AddDays(6);
                    var prevStart = weekStart.AddDays(-7);
                    var prevEnd = weekStart.AddDays(-1);

                    var label = weekStart.Month == weekEnd.Month
                        ? $"Semana del {weekStart.Day} al {weekEnd.Day} de {weekEnd.ToString("MMMM yyyy", SpanishAr)}"
                        : $"Semana del {weekStart.ToString("d MMM", SpanishAr)} al {weekEnd.ToString("d MMM yyyy", SpanishAr)}";

                    return new PeriodBounds(
                        weekStart,
                        weekEnd,
                        prevStart,
                        prevEnd,
                        label,
                        $"vs. {prevStart.ToString("dd/MM", SpanishAr)}–{prevEnd.ToString("dd/MM", SpanishAr)}");
                }
                case "year":
                {
                    var yearStart = new DateOnly(referenceDate.Year, 1, 1);
                    var yearEnd = new DateOnly(referenceDate.Year, 12, 31);
                    var prevStart = new DateOnly(referenceDate.Year - 1, 1, 1);
                    var prevEnd = new DateOnly(referenceDate.Year - 1, 12, 31);

                    return new PeriodBounds(
                        yearStart,
                        yearEnd,
                        prevStart,
                        prevEnd,
                        $"Año {referenceDate.Year}",
                        $"vs. {referenceDate.Year - 1}");
                }
                case "all":
                {
                    return new PeriodBounds(
                        null,
                        null,
                        null,
                        null,
                        "Histórico completo",
                        null);
                }
                default: // month
                {
                    var monthStart = new DateOnly(referenceDate.Year, referenceDate.Month, 1);
                    var monthEnd = monthStart.AddMonths(1).AddDays(-1);
                    var prevStart = monthStart.AddMonths(-1);
                    var prevEnd = monthStart.AddDays(-1);

                    var label = Capitalize(monthStart.ToString("MMMM 'de' yyyy", SpanishAr));
                    var comparisonLabel = $"vs. {prevStart.ToString("MMMM yyyy", SpanishAr)}";

                    return new PeriodBounds(
                        monthStart,
                        monthEnd,
                        prevStart,
                        prevEnd,
                        label,
                        comparisonLabel);
                }
            }
        }

        private static (int ElapsedDays, int TotalDays, bool IsPartial) ComputeDayCounts(
            string period,
            DateOnly rangeFrom,
            DateOnly rangeTo,
            DateOnly today)
        {
            var totalDays = Math.Max(1, rangeTo.DayNumber - rangeFrom.DayNumber + 1);

            if (period == "all")
            {
                return (totalDays, totalDays, false);
            }

            if (rangeFrom <= today && today < rangeTo)
            {
                var elapsed = Math.Max(1, today.DayNumber - rangeFrom.DayNumber + 1);
                return (elapsed, totalDays, true);
            }

            return (totalDays, totalDays, false);
        }

        private static DashboardPeriodSummary BuildSummary(
            List<EnrichedTx> currentTxs,
            List<EnrichedTx>? previousTxs)
        {
            var curr = AggregateTotals(currentTxs);
            var prev = previousTxs != null ? AggregateTotals(previousTxs) : (Totals?)null;

            return new DashboardPeriodSummary
            {
                TotalIncome = curr.Income,
                PreviousTotalIncome = prev?.Income,
                IncomeVariationPct = prev.HasValue ? CalcVariationPct(curr.Income, prev.Value.Income) : null,

                TotalExpenses = curr.Expenses,
                PreviousTotalExpenses = prev?.Expenses,
                ExpenseVariationPct = prev.HasValue ? CalcVariationPct(curr.Expenses, prev.Value.Expenses) : null,

                NetResult = curr.Net,
                PreviousNetResult = prev?.Net,
                NetResultVariationPct = prev.HasValue ? CalcVariationPct(curr.Net, prev.Value.Net) : null,

                NetMarginPct = curr.NetMarginPct,
                PreviousNetMarginPct = prev?.NetMarginPct,
                NetMarginDeltaPts = curr.NetMarginPct.HasValue && prev?.NetMarginPct.HasValue == true
                    ? Round1(curr.NetMarginPct.Value - prev.Value.NetMarginPct.Value)
                    : null,

                AverageIncomeTicket = curr.AvgIncomeTicket,
                PreviousAverageIncomeTicket = prev?.AvgIncomeTicket,
                AverageIncomeTicketVariationPct = prev.HasValue
                    ? CalcVariationPct(curr.AvgIncomeTicket, prev.Value.AvgIncomeTicket)
                    : null,

                AverageExpenseTicket = curr.AvgExpenseTicket,

                IncomeTransactionCount = curr.IncomeCount,
                ExpenseTransactionCount = curr.ExpenseCount,
                TotalTransactionCount = curr.TotalCount,
                PreviousTotalTransactionCount = prev?.TotalCount
            };
        }

        private static DashboardSnapshot BuildMonthlySnapshot(List<EnrichedTx> projected, DateOnly referenceDate)
        {
            var start = new DateOnly(referenceDate.Year, referenceDate.Month, 1);
            var end = start.AddMonths(1).AddDays(-1);
            var prevStart = start.AddMonths(-1);
            var prevEnd = start.AddDays(-1);

            var curr = AggregateTotals(projected.Where(t => t.BusinessDate >= start && t.BusinessDate <= end));
            var prev = AggregateTotals(projected.Where(t => t.BusinessDate >= prevStart && t.BusinessDate <= prevEnd));

            return new DashboardSnapshot
            {
                Label = Capitalize(start.ToString("MMMM yyyy", SpanishAr)),
                ComparisonLabel = $"vs. {prevStart.ToString("MMM yyyy", SpanishAr)}",
                TotalIncome = curr.Income,
                TotalExpenses = curr.Expenses,
                NetResult = curr.Net,
                NetMarginPct = curr.NetMarginPct,
                IncomeVariationPct = CalcVariationPct(curr.Income, prev.Income),
                ExpenseVariationPct = CalcVariationPct(curr.Expenses, prev.Expenses),
                NetResultVariationPct = CalcVariationPct(curr.Net, prev.Net),
                AverageIncomeTicket = curr.AvgIncomeTicket,
                IncomeTransactionCount = curr.IncomeCount,
                ExpenseTransactionCount = curr.ExpenseCount
            };
        }

        private static DashboardSnapshot BuildAnnualSnapshot(List<EnrichedTx> projected, DateOnly referenceDate)
        {
            var start = new DateOnly(referenceDate.Year, 1, 1);
            var end = new DateOnly(referenceDate.Year, 12, 31);
            var prevStart = new DateOnly(referenceDate.Year - 1, 1, 1);
            var prevEnd = new DateOnly(referenceDate.Year - 1, 12, 31);

            var curr = AggregateTotals(projected.Where(t => t.BusinessDate >= start && t.BusinessDate <= end));
            var prev = AggregateTotals(projected.Where(t => t.BusinessDate >= prevStart && t.BusinessDate <= prevEnd));

            return new DashboardSnapshot
            {
                Label = $"Año {referenceDate.Year}",
                ComparisonLabel = $"vs. {referenceDate.Year - 1}",
                TotalIncome = curr.Income,
                TotalExpenses = curr.Expenses,
                NetResult = curr.Net,
                NetMarginPct = curr.NetMarginPct,
                IncomeVariationPct = CalcVariationPct(curr.Income, prev.Income),
                ExpenseVariationPct = CalcVariationPct(curr.Expenses, prev.Expenses),
                NetResultVariationPct = CalcVariationPct(curr.Net, prev.Net),
                AverageIncomeTicket = curr.AvgIncomeTicket,
                IncomeTransactionCount = curr.IncomeCount,
                ExpenseTransactionCount = curr.ExpenseCount
            };
        }

        private static List<CategoryBreakdownItem> BuildCategoryBreakdown(
            List<EnrichedTx> transactions,
            TransactionType type)
        {
            var filtered = transactions.Where(t => t.Type == type).ToList();
            var total = filtered.Sum(t => t.Amount);

            return filtered
                .GroupBy(t => new { t.CategoryId, t.CategoryName })
                .Select(g =>
                {
                    var amount = g.Sum(t => t.Amount);
                    return new CategoryBreakdownItem
                    {
                        CategoryId = g.Key.CategoryId,
                        CategoryName = g.Key.CategoryName,
                        Amount = Round2(amount),
                        Percentage = total > 0 ? Round1((amount / total) * 100m) : 0m,
                        TransactionCount = g.Count()
                    };
                })
                .OrderByDescending(item => item.Amount)
                .ThenBy(item => item.CategoryName)
                .ToList();
        }

        private static List<PaymentMethodBreakdownItem> BuildPaymentMethodBreakdown(List<EnrichedTx> transactions)
        {
            var totalIncome = transactions.Where(t => t.Type == TransactionType.Income).Sum(t => t.Amount);
            var totalExpenses = transactions.Where(t => t.Type == TransactionType.Expense).Sum(t => t.Amount);

            var methods = new[]
            {
                (Method: PaymentMethod.Cash, Label: "Efectivo"),
                (Method: PaymentMethod.Transfer, Label: "Transferencia")
            };

            return methods
                .Select(m =>
                {
                    var incomeTxs = transactions.Where(t => t.Method == m.Method && t.Type == TransactionType.Income).ToList();
                    var expenseTxs = transactions.Where(t => t.Method == m.Method && t.Type == TransactionType.Expense).ToList();
                    var incomeAmount = incomeTxs.Sum(t => t.Amount);
                    var expenseAmount = expenseTxs.Sum(t => t.Amount);

                    return new PaymentMethodBreakdownItem
                    {
                        Method = m.Method.ToString(),
                        Label = m.Label,
                        IncomeAmount = Round2(incomeAmount),
                        IncomePercentage = totalIncome > 0 ? Round1((incomeAmount / totalIncome) * 100m) : 0m,
                        IncomeCount = incomeTxs.Count,
                        ExpenseAmount = Round2(expenseAmount),
                        ExpensePercentage = totalExpenses > 0 ? Round1((expenseAmount / totalExpenses) * 100m) : 0m,
                        ExpenseCount = expenseTxs.Count
                    };
                })
                .ToList();
        }

        private async Task<(int Total, int Open, int Closed)> GetCashRegisterStatsAsync(
            int? agencyId,
            DateOnly? rangeFrom,
            DateOnly? rangeTo,
            CancellationToken cancellationToken)
        {
            IQueryable<CashRegister> query = _context.CashRegisters.AsNoTracking();

            if (agencyId.HasValue)
            {
                query = query.Where(cr => cr.AgencyId == agencyId.Value);
            }

            if (rangeFrom.HasValue)
            {
                query = query.Where(cr => cr.Date >= rangeFrom.Value);
            }

            if (rangeTo.HasValue)
            {
                query = query.Where(cr => cr.Date <= rangeTo.Value);
            }

            var total = await query.CountAsync(cancellationToken);
            var open = await query.CountAsync(cr => cr.ClosedAt == null, cancellationToken);
            return (total, open, total - open);
        }

        private static List<DailyPerformancePoint> BuildDailyPoints(List<EnrichedTx> currentTxs)
        {
            return currentTxs
                .GroupBy(t => t.BusinessDate)
                .Select(g =>
                {
                    var income = g.Where(t => t.Type == TransactionType.Income).Sum(t => t.Amount);
                    var expenses = g.Where(t => t.Type == TransactionType.Expense).Sum(t => t.Amount);
                    return new DailyPerformancePoint
                    {
                        Date = g.Key,
                        Label = Capitalize(g.Key.ToString("ddd d MMM", SpanishAr)),
                        Income = Round2(income),
                        Expenses = Round2(expenses),
                        Net = Round2(income - expenses),
                        TransactionCount = g.Count()
                    };
                })
                .OrderBy(p => p.Date)
                .ToList();
        }

        private static DashboardCashInsights BuildCashInsights(
            DashboardPeriodSummary summary,
            List<DailyPerformancePoint> activeDailyPoints,
            int elapsedDays,
            (int Total, int Open, int Closed) registerStats)
        {
            var activeDaysCount = activeDailyPoints.Count;
            var activeIncomeDays = activeDailyPoints.Where(d => d.Income > 0).ToList();
            var activeIncomeDaysCount = activeIncomeDays.Count;
            var zeroActivityDays = Math.Max(0, elapsedDays - activeDaysCount);

            var topPeakDays = activeDailyPoints
                .Where(d => d.Income > 0)
                .OrderByDescending(d => d.Income)
                .ThenByDescending(d => d.Net)
                .ThenBy(d => d.Date)
                .Take(3)
                .ToList();

            var peakDay = topPeakDays.FirstOrDefault();

            // Días flojos evaluados sobre días con actividad para que los domingos cerrados
            // no oculten los días laborales flojos reales.
            var bottomSlowCandidates = activeDailyPoints
                .OrderBy(d => d.Income)
                .ThenBy(d => d.Net)
                .ThenBy(d => d.Date)
                .ToList();

            var bottomSlowDays = activeDailyPoints.Count > 1
                ? bottomSlowCandidates
                    .Where(d => peakDay == null || d.Date != peakDay.Date)
                    .Take(3)
                    .ToList()
                : new List<DailyPerformancePoint>();

            var slowDay = bottomSlowDays.FirstOrDefault();

            return new DashboardCashInsights
            {
                AverageIncomePerCalendarDay = elapsedDays > 0
                    ? Round2(summary.TotalIncome / elapsedDays)
                    : 0m,
                AverageIncomePerActiveDay = activeIncomeDaysCount > 0
                    ? Round2(summary.TotalIncome / activeIncomeDaysCount)
                    : 0m,
                AverageExpensePerActiveDay = activeDaysCount > 0
                    ? Round2(summary.TotalExpenses / activeDaysCount)
                    : 0m,
                ActiveDaysCount = activeDaysCount,
                ActiveIncomeDaysCount = activeIncomeDaysCount,
                ZeroActivityDaysCount = zeroActivityDays,
                CashRegistersCount = registerStats.Total,
                OpenCashRegistersCount = registerStats.Open,
                ClosedCashRegistersCount = registerStats.Closed,
                PeakDay = peakDay,
                SlowDay = slowDay,
                TopPeakDays = topPeakDays,
                BottomSlowDays = bottomSlowDays
            };
        }

        private static (List<TimeSeriesPoint> Series, string Granularity) BuildSeries(
            string period,
            List<EnrichedTx> currentTxs,
            DateOnly rangeFrom,
            DateOnly rangeTo,
            DateOnly? peakDate,
            DateOnly? slowDate)
        {
            if (period == "day")
            {
                var grouped = currentTxs
                    .GroupBy(t => t.LocalDateTime.Hour)
                    .ToDictionary(g => g.Key, g => g.ToList());

                var minHour = grouped.Count > 0 ? Math.Min(9, grouped.Keys.Min()) : 9;
                var maxHour = grouped.Count > 0 ? Math.Max(21, grouped.Keys.Max()) : 21;

                var points = new List<TimeSeriesPoint>();
                for (var h = minHour; h <= maxHour; h++)
                {
                    grouped.TryGetValue(h, out var txs);
                    var income = txs?.Where(t => t.Type == TransactionType.Income).Sum(t => t.Amount) ?? 0m;
                    var expenses = txs?.Where(t => t.Type == TransactionType.Expense).Sum(t => t.Amount) ?? 0m;
                    points.Add(new TimeSeriesPoint
                    {
                        Key = h.ToString("00", CultureInfo.InvariantCulture),
                        Label = $"{h:00}h",
                        FullLabel = $"{h:00}:00 – {h:00}:59",
                        Income = Round2(income),
                        Expenses = Round2(expenses),
                        Net = Round2(income - expenses),
                        TransactionCount = txs?.Count ?? 0
                    });
                }

                MarkSeriesExtremes(points);
                return (points, "hour");
            }

            if (period == "week" || period == "month")
            {
                var grouped = currentTxs
                    .GroupBy(t => t.BusinessDate)
                    .ToDictionary(g => g.Key, g => g.ToList());

                var points = new List<TimeSeriesPoint>();
                for (var date = rangeFrom; date <= rangeTo; date = date.AddDays(1))
                {
                    grouped.TryGetValue(date, out var txs);
                    var income = txs?.Where(t => t.Type == TransactionType.Income).Sum(t => t.Amount) ?? 0m;
                    var expenses = txs?.Where(t => t.Type == TransactionType.Expense).Sum(t => t.Amount) ?? 0m;

                    var shortLabel = period == "week"
                        ? Capitalize(date.ToString("ddd d", SpanishAr).Replace(".", string.Empty))
                        : date.Day.ToString(CultureInfo.InvariantCulture);

                    points.Add(new TimeSeriesPoint
                    {
                        Key = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                        Label = shortLabel,
                        FullLabel = Capitalize(date.ToString("dddd d 'de' MMMM", SpanishAr)),
                        Income = Round2(income),
                        Expenses = Round2(expenses),
                        Net = Round2(income - expenses),
                        TransactionCount = txs?.Count ?? 0,
                        IsPeak = peakDate.HasValue && date == peakDate.Value,
                        IsSlow = slowDate.HasValue && date == slowDate.Value
                    });
                }

                return (points, "day");
            }

            if (period == "year")
            {
                var grouped = currentTxs
                    .GroupBy(t => t.BusinessDate.Month)
                    .ToDictionary(g => g.Key, g => g.ToList());

                var points = new List<TimeSeriesPoint>();
                for (var month = 1; month <= 12; month++)
                {
                    grouped.TryGetValue(month, out var txs);
                    var date = new DateOnly(rangeFrom.Year, month, 1);
                    var income = txs?.Where(t => t.Type == TransactionType.Income).Sum(t => t.Amount) ?? 0m;
                    var expenses = txs?.Where(t => t.Type == TransactionType.Expense).Sum(t => t.Amount) ?? 0m;

                    points.Add(new TimeSeriesPoint
                    {
                        Key = date.ToString("yyyy-MM", CultureInfo.InvariantCulture),
                        Label = Capitalize(date.ToString("MMM", SpanishAr).Replace(".", string.Empty)),
                        FullLabel = Capitalize(date.ToString("MMMM yyyy", SpanishAr)),
                        Income = Round2(income),
                        Expenses = Round2(expenses),
                        Net = Round2(income - expenses),
                        TransactionCount = txs?.Count ?? 0
                    });
                }

                MarkSeriesExtremes(points);
                return (points, "month");
            }

            // all: por mes si abarca <= 24 meses, por año si supera los 24 meses
            var totalMonths = ((rangeTo.Year - rangeFrom.Year) * 12) + (rangeTo.Month - rangeFrom.Month) + 1;
            if (totalMonths <= 24)
            {
                var startMonth = new DateOnly(rangeFrom.Year, rangeFrom.Month, 1);
                var endMonth = new DateOnly(rangeTo.Year, rangeTo.Month, 1);
                var grouped = currentTxs
                    .GroupBy(t => (t.BusinessDate.Year, t.BusinessDate.Month))
                    .ToDictionary(g => g.Key, g => g.ToList());

                var points = new List<TimeSeriesPoint>();
                for (var cursor = startMonth; cursor <= endMonth; cursor = cursor.AddMonths(1))
                {
                    grouped.TryGetValue((cursor.Year, cursor.Month), out var txs);
                    var income = txs?.Where(t => t.Type == TransactionType.Income).Sum(t => t.Amount) ?? 0m;
                    var expenses = txs?.Where(t => t.Type == TransactionType.Expense).Sum(t => t.Amount) ?? 0m;

                    points.Add(new TimeSeriesPoint
                    {
                        Key = cursor.ToString("yyyy-MM", CultureInfo.InvariantCulture),
                        Label = Capitalize(cursor.ToString("MMM yy", SpanishAr).Replace(".", string.Empty)),
                        FullLabel = Capitalize(cursor.ToString("MMMM yyyy", SpanishAr)),
                        Income = Round2(income),
                        Expenses = Round2(expenses),
                        Net = Round2(income - expenses),
                        TransactionCount = txs?.Count ?? 0
                    });
                }

                MarkSeriesExtremes(points);
                return (points, "month");
            }
            else
            {
                var grouped = currentTxs
                    .GroupBy(t => t.BusinessDate.Year)
                    .ToDictionary(g => g.Key, g => g.ToList());

                var points = new List<TimeSeriesPoint>();
                for (var year = rangeFrom.Year; year <= rangeTo.Year; year++)
                {
                    grouped.TryGetValue(year, out var txs);
                    var income = txs?.Where(t => t.Type == TransactionType.Income).Sum(t => t.Amount) ?? 0m;
                    var expenses = txs?.Where(t => t.Type == TransactionType.Expense).Sum(t => t.Amount) ?? 0m;

                    points.Add(new TimeSeriesPoint
                    {
                        Key = year.ToString(CultureInfo.InvariantCulture),
                        Label = year.ToString(CultureInfo.InvariantCulture),
                        FullLabel = $"Año {year}",
                        Income = Round2(income),
                        Expenses = Round2(expenses),
                        Net = Round2(income - expenses),
                        TransactionCount = txs?.Count ?? 0
                    });
                }

                MarkSeriesExtremes(points);
                return (points, "year");
            }
        }

        private static void MarkSeriesExtremes(List<TimeSeriesPoint> points)
        {
            var active = points.Where(p => p.TransactionCount > 0).ToList();
            if (active.Count == 0)
            {
                return;
            }

            var peak = active
                .Where(p => p.Income > 0)
                .OrderByDescending(p => p.Income)
                .ThenByDescending(p => p.Net)
                .FirstOrDefault();

            if (peak != null)
            {
                peak.IsPeak = true;
            }

            if (active.Count > 1)
            {
                var slow = active
                    .Where(p => p != peak)
                    .OrderBy(p => p.Income)
                    .ThenBy(p => p.Net)
                    .FirstOrDefault();

                if (slow != null)
                {
                    slow.IsSlow = true;
                }
            }
        }

        private async Task<DashboardCommercialHealth> BuildCommercialHealthAsync(
            List<EnrichedTx> currentTxs,
            decimal totalIncomeInPeriod,
            DateOnly? rangeFrom,
            DateOnly? rangeTo,
            CancellationToken cancellationToken)
        {
            // Descuentos otorgados sobre pagos efectivamente vinculados a las transacciones filtradas
            // (respeta tanto período como sucursal).
            var paymentIds = currentTxs
                .Where(t => t.PaymentId.HasValue)
                .Select(t => t.PaymentId!.Value)
                .Distinct()
                .ToList();

            decimal totalDiscounts = 0m;
            int discountedPaymentsCount = 0;

            if (paymentIds.Count > 0)
            {
                var paymentDiscounts = await _context.Payments
                    .AsNoTracking()
                    .Where(p => paymentIds.Contains(p.Id) && p.DiscountAmount > 0)
                    .Select(p => p.DiscountAmount)
                    .ToListAsync(cancellationToken);

                totalDiscounts = paymentDiscounts.Sum();
                discountedPaymentsCount = paymentDiscounts.Count;
            }

            var grossRevenue = totalIncomeInPeriod + totalDiscounts;
            decimal? discountRatePct = grossRevenue > 0
                ? Round1((totalDiscounts / grossRevenue) * 100m)
                : null;

            // Estado actual de cartera de cargos (global del estudio)
            var activeCharges = await _context.Charges
                .AsNoTracking()
                .Where(c => c.Status != ChargeStatus.Cancelled)
                .Select(c => new
                {
                    c.Id,
                    c.Amount,
                    c.Status,
                    Settled = _context.ChargePayments
                        .Where(cp => cp.ChargeId == c.Id)
                        .Sum(cp => (decimal?)(cp.Amount + cp.DiscountAmount)) ?? 0m
                })
                .ToListAsync(cancellationToken);

            decimal totalChargeAmount = 0m;
            decimal settledTotal = 0m;
            decimal pendingAmount = 0m;
            int pendingCount = 0;
            decimal overdueAmount = 0m;
            int overdueCount = 0;

            foreach (var c in activeCharges)
            {
                totalChargeAmount += c.Amount;
                var effectiveSettled = c.Status == ChargeStatus.Paid
                    ? c.Amount
                    : Math.Min(c.Amount, c.Settled);
                settledTotal += effectiveSettled;
                var remaining = Math.Max(0m, c.Amount - effectiveSettled);

                if (c.Status == ChargeStatus.Pending || c.Status == ChargeStatus.PartiallyPaid)
                {
                    pendingAmount += remaining;
                    pendingCount++;
                }
                else if (c.Status == ChargeStatus.Expired)
                {
                    overdueAmount += remaining;
                    overdueCount++;
                }
            }

            decimal? collectionRatePct = totalChargeAmount > 0
                ? Round1((settledTotal / totalChargeAmount) * 100m)
                : null;

            // Indicadores de comunidad (global del estudio)
            var totalStudents = await _context.Students.AsNoTracking().CountAsync(cancellationToken);
            var activeStudents = await _context.Students.AsNoTracking().CountAsync(s => s.IsActive, cancellationToken);
            var withFitnessCert = await _context.Students
                .AsNoTracking()
                .CountAsync(s => s.IsActive && s.FitnessCertificate, cancellationToken);

            var newStudentsQuery = _context.Students.AsNoTracking();
            if (rangeFrom.HasValue && rangeTo.HasValue)
            {
                var (fromUtc, toUtcExclusive) = _businessTime.GetUtcRangeForBusinessDates(rangeFrom.Value, rangeTo.Value);
                newStudentsQuery = newStudentsQuery.Where(s => s.CreatedAt >= fromUtc && s.CreatedAt < toUtcExclusive);
            }
            var newStudents = await newStudentsQuery.CountAsync(cancellationToken);

            var activeEnrollments = await _context.StudentCrew
                .AsNoTracking()
                .CountAsync(sc => sc.Student.IsActive, cancellationToken);

            return new DashboardCommercialHealth
            {
                TotalDiscountsInPeriod = Round2(totalDiscounts),
                DiscountedPaymentsCount = discountedPaymentsCount,
                DiscountRatePct = discountRatePct,
                PendingChargesAmount = Round2(pendingAmount),
                PendingChargesCount = pendingCount,
                OverdueChargesAmount = Round2(overdueAmount),
                OverdueChargesCount = overdueCount,
                CollectionRatePct = collectionRatePct,
                ActiveStudentsCount = activeStudents,
                TotalStudentsCount = totalStudents,
                NewStudentsInPeriod = newStudents,
                StudentsWithFitnessCertCount = withFitnessCert,
                ActiveEnrollmentsCount = activeEnrollments
            };
        }

        private static Totals AggregateTotals(IEnumerable<EnrichedTx> transactions)
        {
            decimal income = 0m;
            decimal expenses = 0m;
            int incomeCount = 0;
            int expenseCount = 0;

            foreach (var tx in transactions)
            {
                if (tx.Type == TransactionType.Income)
                {
                    income += tx.Amount;
                    incomeCount++;
                }
                else
                {
                    expenses += tx.Amount;
                    expenseCount++;
                }
            }

            var net = income - expenses;
            decimal? margin = income > 0 ? Round1((net / income) * 100m) : null;
            var avgIncomeTicket = incomeCount > 0 ? Round2(income / incomeCount) : 0m;
            var avgExpenseTicket = expenseCount > 0 ? Round2(expenses / expenseCount) : 0m;

            return new Totals(
                Round2(income),
                Round2(expenses),
                Round2(net),
                margin,
                avgIncomeTicket,
                avgExpenseTicket,
                incomeCount,
                expenseCount,
                incomeCount + expenseCount);
        }

        private static decimal? CalcVariationPct(decimal current, decimal previous)
        {
            if (previous == 0m)
            {
                return current == 0m ? 0m : null;
            }

            return Round1(((current - previous) / Math.Abs(previous)) * 100m);
        }

        private static decimal Round1(decimal value) => Math.Round(value, 1, MidpointRounding.AwayFromZero);
        private static decimal Round2(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);

        private static DateOnly MinDate(params DateOnly[] dates) => dates.Min();
        private static DateOnly MaxDate(params DateOnly[] dates) => dates.Max();

        private static string Capitalize(string text)
        {
            if (string.IsNullOrEmpty(text)) return text;
            return char.ToUpper(text[0], SpanishAr) + text[1..];
        }

        private sealed record PeriodBounds(
            DateOnly? RangeFrom,
            DateOnly? RangeTo,
            DateOnly? PreviousFrom,
            DateOnly? PreviousTo,
            string PeriodLabel,
            string? ComparisonLabel);

        private sealed record TxProjection(
            int Id,
            decimal Amount,
            TransactionType Type,
            PaymentMethod Method,
            int CategoryId,
            string CategoryName,
            int? PaymentId,
            DateTime CreatedAt);

        private sealed record EnrichedTx(
            int Id,
            decimal Amount,
            TransactionType Type,
            PaymentMethod Method,
            int CategoryId,
            string CategoryName,
            int? PaymentId,
            DateTime LocalDateTime,
            DateOnly BusinessDate);

        private readonly record struct Totals(
            decimal Income,
            decimal Expenses,
            decimal Net,
            decimal? NetMarginPct,
            decimal AvgIncomeTicket,
            decimal AvgExpenseTicket,
            int IncomeCount,
            int ExpenseCount,
            int TotalCount);
    }
}
