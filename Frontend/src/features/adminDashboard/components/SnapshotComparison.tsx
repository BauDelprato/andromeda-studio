import { LuTrendingDown, LuTrendingUp } from "react-icons/lu";
import type { DashboardSnapshot } from "../types/adminDashboard";
import {
  formatCurrency,
  formatPercent,
  formatVariation,
} from "../utils/dashboardFormatters";
import styles from "./SnapshotComparison.module.css";

interface SnapshotComparisonProps {
  monthly: DashboardSnapshot;
  annual: DashboardSnapshot;
}

function VariationPill({
  value,
  invert = false,
}: {
  value: number | null;
  invert?: boolean;
}) {
  if (value === null) {
    return <span className={`${styles.pill} ${styles.pillNeutral}`}>Sin base</span>;
  }

  const isZero = value === 0;
  const isUp = value > 0;
  const isGood = isZero ? null : invert ? !isUp : isUp;

  const tone =
    isGood === null
      ? styles.pillNeutral
      : isGood
        ? styles.pillPositive
        : styles.pillNegative;

  return (
    <span className={`${styles.pill} ${tone}`}>
      {!isZero &&
        (isUp ? (
          <LuTrendingUp size={11} aria-hidden="true" />
        ) : (
          <LuTrendingDown size={11} aria-hidden="true" />
        ))}
      {formatVariation(value)}
    </span>
  );
}

function SnapshotCard({
  tag,
  snapshot,
}: {
  tag: string;
  snapshot: DashboardSnapshot;
}) {
  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <div>
          <span className={styles.tag}>{tag}</span>
          <h3 className={styles.title}>{snapshot.label}</h3>
        </div>
        <span className={styles.comparison}>{snapshot.comparisonLabel}</span>
      </header>

      <div className={styles.metrics}>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Ingresos</span>
          <strong className={styles.incomeValue}>
            {formatCurrency(snapshot.totalIncome)}
          </strong>
          <VariationPill value={snapshot.incomeVariationPct} />
        </div>

        <div className={styles.metric}>
          <span className={styles.metricLabel}>Egresos</span>
          <strong className={styles.expenseValue}>
            {formatCurrency(snapshot.totalExpenses)}
          </strong>
          <VariationPill value={snapshot.expenseVariationPct} invert />
        </div>

        <div className={styles.metric}>
          <span className={styles.metricLabel}>Resultado neto</span>
          <strong
            className={
              snapshot.netResult >= 0 ? styles.netPositive : styles.expenseValue
            }
          >
            {formatCurrency(snapshot.netResult)}
          </strong>
          <VariationPill value={snapshot.netResultVariationPct} />
        </div>

        <div className={styles.metric}>
          <span className={styles.metricLabel}>Margen / Ticket prom.</span>
          <strong className={styles.neutralValue}>
            {formatPercent(snapshot.netMarginPct)}
          </strong>
          <span className={styles.ticketHint}>
            {formatCurrency(snapshot.averageIncomeTicket)} ·{" "}
            {snapshot.incomeTransactionCount} ing.
          </span>
        </div>
      </div>
    </article>
  );
}

export function SnapshotComparison({
  monthly,
  annual,
}: SnapshotComparisonProps) {
  return (
    <section
      className={styles.grid}
      aria-label="Comparativa rápida mensual y anual"
    >
      <SnapshotCard tag="Resumen mensual" snapshot={monthly} />
      <SnapshotCard tag="Resumen anual" snapshot={annual} />
    </section>
  );
}
