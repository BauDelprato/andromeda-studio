import {
  LuChartColumn,
  LuCircleDollarSign,
  LuPercent,
  LuReceipt,
  LuShieldCheck,
  LuTrendingDown,
  LuTrendingUp,
} from "react-icons/lu";
import { CashFlowBarChart } from "../components/CashFlowBarChart";
import { CashInsightsPanel } from "../components/CashInsightsPanel";
import { CommercialHealthStrip } from "../components/CommercialHealthStrip";
import { DonutChart } from "../components/DonutChart";
import { KpiCard } from "../components/KpiCard";
import { PeriodControls } from "../components/PeriodControls";
import { SnapshotComparison } from "../components/SnapshotComparison";
import {
  EXPENSE_CHART_PALETTE,
  INCOME_CHART_PALETTE,
} from "../constants/chartPalette";
import { useAdminDashboard } from "../hooks/useAdminDashboard";
import {
  formatCurrency,
  formatGeneratedTime,
  formatPercent,
  formatPointsDelta,
} from "../utils/dashboardFormatters";
import styles from "./AdminDashboardPage.module.css";

function getSeriesTitle(granularity: string): { title: string; subtitle: string } {
  switch (granularity) {
    case "hour":
      return {
        title: "Evolución por Hora del Día",
        subtitle: "Ingresos, egresos y resultado neto por franja horaria",
      };
    case "month":
      return {
        title: "Evolución Mensual",
        subtitle: "Comparativa de ingresos, egresos y resultado neto mes a mes",
      };
    case "year":
      return {
        title: "Evolución Anual",
        subtitle: "Comparativa histórica año por año",
      };
    default:
      return {
        title: "Flujo Diario de Caja",
        subtitle: "Visualizá fácilmente ingresos, egresos, días pico y días flojos",
      };
  }
}

export function AdminDashboardPage() {
  const dashboard = useAdminDashboard();
  const { stats, isLoading, error } = dashboard;

  const seriesMeta = stats
    ? getSeriesTitle(stats.seriesGranularity)
    : getSeriesTitle("day");

  const hasPrevious = stats !== null && stats.period !== "all";
  const cmpSuffix = stats?.comparisonLabel ?? undefined;

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.topBarLeft}>
          <h1 className={styles.pageTitle}>Dashboard Comercial</h1>
          <span className={styles.adminBadge}>
            <LuShieldCheck size={14} aria-hidden="true" />
            Solo Admin
          </span>
          {stats && (
            <span className={styles.periodBadge}>{stats.periodLabel}</span>
          )}
        </div>

        <div className={styles.topBarRight}>
          {stats?.isPartialPeriod && (
            <span className={styles.partialBadge}>
              Período en curso ({stats.elapsedDays} de {stats.totalDaysInPeriod} días)
            </span>
          )}
          {stats && (
            <span className={styles.updatedAt}>
              Actualizado {formatGeneratedTime(stats.generatedAtUtc)} hs
            </span>
          )}
        </div>
      </header>

      <PeriodControls
        period={dashboard.period}
        onPeriodChange={dashboard.setPeriod}
        referenceDate={dashboard.referenceDate}
        onReferenceDateChange={dashboard.setReferenceDate}
        onPrevious={dashboard.goPrevious}
        onNext={dashboard.goNext}
        onToday={dashboard.goToday}
        agencies={dashboard.agencies}
        agencyId={dashboard.agencyId}
        onAgencyChange={dashboard.setAgencyId}
        isLoading={isLoading}
        onReload={dashboard.reload}
      />

      {error && (
        <div className={styles.errorBanner} role="alert">
          <div>
            <strong>No se pudo cargar el dashboard.</strong>
            <p>{error}</p>
          </div>
          <button
            type="button"
            className={styles.retryBtn}
            onClick={dashboard.reload}
          >
            Reintentar
          </button>
        </div>
      )}

      {!stats && isLoading && (
        <div className={styles.skeletonLayout} aria-label="Cargando estadísticas">
          <div className={styles.skeletonKpiRow}>
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className={styles.skeletonCard} />
            ))}
          </div>
          <div className={styles.skeletonChart} />
          <div className={styles.skeletonDonutRow}>
            <div className={styles.skeletonCardTall} />
            <div className={styles.skeletonCardTall} />
          </div>
        </div>
      )}

      {stats && (
        <div className={isLoading ? styles.loadingOverlay : styles.content}>
          {/* KPIs principales del período seleccionado */}
          <section className={styles.kpiGrid} aria-label="Indicadores principales">
            <KpiCard
              label="Ingresos totales"
              value={formatCurrency(stats.summary.totalIncome)}
              icon={LuTrendingUp}
              tone="green"
              variationPct={hasPrevious ? stats.summary.incomeVariationPct : undefined}
              variationSuffix={
                hasPrevious
                  ? cmpSuffix
                  : `${stats.summary.incomeTransactionCount} transacciones de ingreso`
              }
              hideVariation={!hasPrevious}
            />

            <KpiCard
              label="Egresos totales"
              value={formatCurrency(stats.summary.totalExpenses)}
              icon={LuTrendingDown}
              tone="red"
              variationPct={hasPrevious ? stats.summary.expenseVariationPct : undefined}
              variationSuffix={
                hasPrevious
                  ? cmpSuffix
                  : `${stats.summary.expenseTransactionCount} transacciones de egreso`
              }
              invertSentiment
              hideVariation={!hasPrevious}
            />

            <KpiCard
              label="Resultado neto"
              value={formatCurrency(stats.summary.netResult)}
              icon={LuCircleDollarSign}
              tone={stats.summary.netResult >= 0 ? "plum" : "red"}
              variationPct={hasPrevious ? stats.summary.netResultVariationPct : undefined}
              variationSuffix={
                hasPrevious
                  ? cmpSuffix
                  : `${stats.summary.totalTransactionCount} movimientos totales`
              }
              hideVariation={!hasPrevious}
            />

            <KpiCard
              label="Resultado neto (%)"
              value={formatPercent(stats.summary.netMarginPct)}
              icon={LuPercent}
              tone={
                stats.summary.netMarginPct === null
                  ? "neutral"
                  : stats.summary.netMarginPct >= 0
                    ? "plum"
                    : "red"
              }
              customBadgeText={
                hasPrevious && stats.summary.netMarginDeltaPts !== null
                  ? formatPointsDelta(stats.summary.netMarginDeltaPts)
                  : null
              }
              customBadgePositive={
                stats.summary.netMarginDeltaPts === null
                  ? null
                  : stats.summary.netMarginDeltaPts >= 0
              }
              subtitle="Margen sobre ingresos"
              hideVariation={!hasPrevious || stats.summary.netMarginDeltaPts === null}
            />

            <KpiCard
              label="Ticket promedio (ingresos)"
              value={formatCurrency(stats.summary.averageIncomeTicket)}
              icon={LuReceipt}
              tone="plum"
              variationPct={
                hasPrevious ? stats.summary.averageIncomeTicketVariationPct : undefined
              }
              variationSuffix={`${stats.summary.incomeTransactionCount} ing. · Egreso prom.: ${formatCurrency(stats.summary.averageExpenseTicket)}`}
              hideVariation={!hasPrevious}
            />
          </section>

          {/* Resumen rápido Mensual vs. Anual */}
          <SnapshotComparison
            monthly={stats.monthlySnapshot}
            annual={stats.annualSnapshot}
          />

          {/* Gráfico de barras principal */}
          <CashFlowBarChart
            title={seriesMeta.title}
            subtitle={
              stats.agencyName
                ? `${seriesMeta.subtitle} · Sucursal: ${stats.agencyName}`
                : `${seriesMeta.subtitle} · Todas las sucursales`
            }
            series={stats.series}
            granularity={stats.seriesGranularity}
            averageDailyIncome={
              stats.seriesGranularity === "day"
                ? stats.cashInsights.averageIncomePerCalendarDay
                : null
            }
          />

          {/* Gráficos de rueda por Categoría */}
          <section className={styles.chartsTwoCol} aria-label="Distribución por categoría">
            <DonutChart
              title="Ingresos por Categoría"
              subtitle="Participación porcentual sobre el total de ingresos"
              items={stats.incomeByCategory}
              palette={INCOME_CHART_PALETTE}
              centerLabel="Ingresos"
              emptyMessage="No se registraron ingresos en este período."
            />

            <DonutChart
              title="Egresos por Categoría"
              subtitle="Participación porcentual sobre el total de egresos"
              items={stats.expensesByCategory}
              palette={EXPENSE_CHART_PALETTE}
              centerLabel="Egresos"
              emptyMessage="No se registraron egresos en este período."
            />
          </section>

          {/* Panel de Caja (promedios, pico/flojo) + Medios de pago */}
          <CashInsightsPanel
            period={stats.period}
            insights={stats.cashInsights}
            paymentMethods={stats.paymentMethods}
            elapsedDays={stats.elapsedDays}
            totalDaysInPeriod={stats.totalDaysInPeriod}
          />

          {/* Salud comercial extra */}
          <CommercialHealthStrip
            health={stats.commercialHealth}
            agencyScoped={stats.agencyId !== null}
          />

          {stats.summary.totalTransactionCount === 0 && (
            <div className={styles.emptyNotice}>
              <LuChartColumn size={18} aria-hidden="true" />
              <span>
                No hubo transacciones en <strong>{stats.periodLabel}</strong>
                {stats.agencyName ? ` para ${stats.agencyName}` : ""}. Probá
                cambiar de período o seleccionar <strong>Todo</strong> para ver
                el histórico completo.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminDashboardPage;
