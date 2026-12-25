import { LuArrowDownRight, LuArrowUpRight, LuCalendar, LuClock } from "react-icons/lu";
import type {
  DailyPerformancePoint,
  DashboardCashInsights,
  DashboardPeriod,
  PaymentMethodBreakdownItem,
} from "../types/adminDashboard";
import {
  formatCurrency,
  formatPercent,
  formatShortDate,
} from "../utils/dashboardFormatters";
import styles from "./CashInsightsPanel.module.css";

interface CashInsightsPanelProps {
  period: DashboardPeriod;
  insights: DashboardCashInsights;
  paymentMethods: PaymentMethodBreakdownItem[];
  elapsedDays: number;
  totalDaysInPeriod: number;
}

function DayRow({
  point,
  variant,
}: {
  point: DailyPerformancePoint;
  variant: "peak" | "slow";
}) {
  return (
    <li className={styles.dayRow}>
      <span
        className={`${styles.rankDot} ${variant === "peak" ? styles.dotPeak : styles.dotSlow}`}
        aria-hidden="true"
      />
      <div className={styles.dayInfo}>
        <strong className={styles.dayLabel}>{point.label}</strong>
        <span className={styles.dayMeta}>
          {formatShortDate(point.date)} · {point.transactionCount} mov.
        </span>
      </div>
      <div className={styles.dayValues}>
        <strong className={variant === "peak" ? styles.positiveText : styles.slowText}>
          {formatCurrency(point.income)}
        </strong>
        <span className={styles.dayNet}>Neto: {formatCurrency(point.net)}</span>
      </div>
    </li>
  );
}

export function CashInsightsPanel({
  period,
  insights,
  paymentMethods,
  elapsedDays,
  totalDaysInPeriod,
}: CashInsightsPanelProps) {
  const isSingleDay = period === "day";

  return (
    <section className={styles.grid} aria-label="Análisis de caja y medios de pago">
      {/* Métricas de Caja */}
      <article className={styles.card}>
        <header className={styles.cardHeader}>
          <div>
            <h3 className={styles.cardTitle}>Ritmo de Caja</h3>
            <p className={styles.cardSubtitle}>
              Promedios diarios y sesiones registradas en el período
            </p>
          </div>
          <span className={styles.pill}>
            <LuCalendar size={13} aria-hidden="true" />
            {elapsedDays < totalDaysInPeriod
              ? `${elapsedDays} / ${totalDaysInPeriod} días`
              : `${totalDaysInPeriod} ${totalDaysInPeriod === 1 ? "día" : "días"}`}
          </span>
        </header>

        <div className={styles.metricsGrid}>
          <div className={styles.metricTile}>
            <span className={styles.metricLabel}>Ingreso promedio / día</span>
            <strong className={styles.metricValue}>
              {formatCurrency(insights.averageIncomePerCalendarDay)}
            </strong>
            <span className={styles.metricHint}>Sobre días transcurridos</span>
          </div>

          <div className={styles.metricTile}>
            <span className={styles.metricLabel}>Promedio / día con ingresos</span>
            <strong className={styles.metricValue}>
              {formatCurrency(insights.averageIncomePerActiveDay)}
            </strong>
            <span className={styles.metricHint}>
              {insights.activeIncomeDaysCount}{" "}
              {insights.activeIncomeDaysCount === 1 ? "día activo" : "días activos"}
            </span>
          </div>

          <div className={styles.metricTile}>
            <span className={styles.metricLabel}>Egreso promedio / día activo</span>
            <strong className={styles.metricValue}>
              {formatCurrency(insights.averageExpensePerActiveDay)}
            </strong>
            <span className={styles.metricHint}>
              {insights.zeroActivityDaysCount}{" "}
              {insights.zeroActivityDaysCount === 1 ? "día sin mov." : "días sin mov."}
            </span>
          </div>

          <div className={styles.metricTile}>
            <span className={styles.metricLabel}>Cajas del período</span>
            <strong className={styles.metricValue}>
              {insights.cashRegistersCount}
            </strong>
            <span className={styles.metricHint}>
              {insights.closedCashRegistersCount} cerradas ·{" "}
              {insights.openCashRegistersCount} abiertas
            </span>
          </div>
        </div>
      </article>

      {/* Días pico y días flojos */}
      <article className={styles.card}>
        <header className={styles.cardHeader}>
          <div>
            <h3 className={styles.cardTitle}>Días Pico y Días Flojos</h3>
            <p className={styles.cardSubtitle}>
              Comparativa entre días con movimiento registrado
            </p>
          </div>
        </header>

        {isSingleDay ? (
          <div className={styles.infoNote}>
            <LuClock size={18} aria-hidden="true" />
            <span>
              En vista diaria se destaca la <strong>hora pico y floja</strong>{" "}
              directamente en el gráfico de barras. Elegí semana, mes, año o todo
              para comparar días entre sí.
            </span>
          </div>
        ) : insights.topPeakDays.length === 0 && insights.bottomSlowDays.length === 0 ? (
          <div className={styles.emptyState}>
            Sin actividad suficiente para identificar días pico y flojos.
          </div>
        ) : (
          <div className={styles.peaksGrid}>
            <div className={styles.peaksColumn}>
              <h4 className={styles.subHeadingPeak}>
                <LuArrowUpRight size={15} aria-hidden="true" />
                Mejores días
              </h4>
              {insights.topPeakDays.length === 0 ? (
                <p className={styles.miniEmpty}>Sin ingresos registrados.</p>
              ) : (
                <ul className={styles.dayList}>
                  {insights.topPeakDays.map((day) => (
                    <DayRow key={day.date} point={day} variant="peak" />
                  ))}
                </ul>
              )}
            </div>

            <div className={styles.peaksColumn}>
              <h4 className={styles.subHeadingSlow}>
                <LuArrowDownRight size={15} aria-hidden="true" />
                Días más flojos (activos)
              </h4>
              {insights.bottomSlowDays.length === 0 ? (
                <p className={styles.miniEmpty}>
                  Se necesitan al menos 2 días activos para comparar.
                </p>
              ) : (
                <ul className={styles.dayList}>
                  {insights.bottomSlowDays.map((day) => (
                    <DayRow key={day.date} point={day} variant="slow" />
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </article>

      {/* Medios de Pago */}
      <article className={styles.card}>
        <header className={styles.cardHeader}>
          <div>
            <h3 className={styles.cardTitle}>Medios de Pago</h3>
            <p className={styles.cardSubtitle}>
              Distribución entre efectivo y transferencia
            </p>
          </div>
        </header>

        <div className={styles.methodsList}>
          {paymentMethods.map((item) => (
            <div key={item.method} className={styles.methodItem}>
              <div className={styles.methodHeader}>
                <span className={styles.methodName}>{item.label}</span>
                <span className={styles.methodShare}>
                  {formatPercent(item.incomePercentage)} de ingresos
                </span>
              </div>

              <div className={styles.progressTrack} aria-hidden="true">
                <div
                  className={styles.progressFill}
                  style={{
                    width: `${Math.min(100, Math.max(0, item.incomePercentage))}%`,
                    backgroundColor:
                      item.method === "Cash" ? "#631d82" : "#0d9488",
                  }}
                />
              </div>

              <div className={styles.methodNumbers}>
                <span>
                  Ingresos:{" "}
                  <strong>{formatCurrency(item.incomeAmount)}</strong>{" "}
                  <small>({item.incomeCount} mov.)</small>
                </span>
                <span>
                  Egresos:{" "}
                  <strong>{formatCurrency(item.expenseAmount)}</strong>{" "}
                  <small>({item.expenseCount} mov.)</small>
                </span>
              </div>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
