import {
  LuActivity,
  LuCircleDollarSign,
  LuPercent,
  LuUsers,
} from "react-icons/lu";
import type { DashboardCommercialHealth } from "../types/adminDashboard";
import { formatCurrency, formatPercent } from "../utils/dashboardFormatters";
import styles from "./CommercialHealthStrip.module.css";

interface CommercialHealthStripProps {
  health: DashboardCommercialHealth;
  agencyScoped: boolean;
}

export function CommercialHealthStrip({
  health,
  agencyScoped,
}: CommercialHealthStripProps) {
  const fitnessPct =
    health.activeStudentsCount > 0
      ? (health.studentsWithFitnessCertCount / health.activeStudentsCount) * 100
      : null;

  return (
    <section
      className={styles.section}
      aria-label="Salud comercial y comunidad"
    >
      <div className={styles.sectionHeader}>
        <div>
          <h3 className={styles.heading}>Salud Comercial y Comunidad</h3>
          <p className={styles.subheading}>
            Indicadores complementarios de descuentos, cobranzas y alumnos
            {agencyScoped ? " (cartera y alumnos corresponden al total del estudio)" : ""}
          </p>
        </div>
      </div>

      <div className={styles.grid}>
        <article className={styles.tile}>
          <div className={styles.tileHead}>
            <span className={styles.tileLabel}>Descuentos otorgados</span>
            <span className={styles.iconWrap}>
              <LuPercent size={16} aria-hidden="true" />
            </span>
          </div>
          <strong className={styles.tileValue}>
            {formatCurrency(health.totalDiscountsInPeriod)}
          </strong>
          <span className={styles.tileHint}>
            {health.discountedPaymentsCount} pagos con descuento ·{" "}
            {formatPercent(health.discountRatePct)} del bruto
          </span>
        </article>

        <article className={styles.tile}>
          <div className={styles.tileHead}>
            <span className={styles.tileLabel}>Tasa de cobranza (cartera)</span>
            <span className={styles.iconWrap}>
              <LuActivity size={16} aria-hidden="true" />
            </span>
          </div>
          <strong className={styles.tileValue}>
            {formatPercent(health.collectionRatePct)}
          </strong>
          <span className={styles.tileHint}>
            Cargos cobrados sobre el total no cancelado
          </span>
        </article>

        <article className={styles.tile}>
          <div className={styles.tileHead}>
            <span className={styles.tileLabel}>Pendiente / Vencido</span>
            <span className={`${styles.iconWrap} ${health.overdueChargesAmount > 0 ? styles.iconWarn : ""}`}>
              <LuCircleDollarSign size={16} aria-hidden="true" />
            </span>
          </div>
          <strong className={styles.tileValue}>
            {formatCurrency(health.pendingChargesAmount + health.overdueChargesAmount)}
          </strong>
          <span className={styles.tileHint}>
            Pend.: {formatCurrency(health.pendingChargesAmount)} ({health.pendingChargesCount}) · Venc.:{" "}
            {formatCurrency(health.overdueChargesAmount)} ({health.overdueChargesCount})
          </span>
        </article>

        <article className={styles.tile}>
          <div className={styles.tileHead}>
            <span className={styles.tileLabel}>Alumnos activos</span>
            <span className={styles.iconWrap}>
              <LuUsers size={16} aria-hidden="true" />
            </span>
          </div>
          <strong className={styles.tileValue}>
            {health.activeStudentsCount}{" "}
            <small className={styles.mutedRatio}>/ {health.totalStudentsCount}</small>
          </strong>
          <span className={styles.tileHint}>
            +{health.newStudentsInPeriod} nuevos · {health.activeEnrollmentsCount} inscrip. · Apto:{" "}
            {formatPercent(fitnessPct)}
          </span>
        </article>
      </div>
    </section>
  );
}
