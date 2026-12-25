import type { IconType } from "react-icons";
import { LuTrendingDown, LuTrendingUp } from "react-icons/lu";
import { formatVariation } from "../utils/dashboardFormatters";
import styles from "./KpiCard.module.css";

type AccentTone = "plum" | "green" | "red" | "neutral";

interface KpiCardProps {
  label: string;
  value: string;
  subtitle?: string;
  icon: IconType;
  tone?: AccentTone;
  variationPct?: number | null;
  variationSuffix?: string;
  /** Cuando es true (ej. Egresos), una subida se pinta en rojo y una baja en verde. */
  invertSentiment?: boolean;
  /** Texto custom en lugar del badge de variación porcentual (ej. "+3,2 pp"). */
  customBadgeText?: string | null;
  customBadgePositive?: boolean | null;
  hideVariation?: boolean;
}

export function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = "plum",
  variationPct,
  variationSuffix,
  invertSentiment = false,
  customBadgeText,
  customBadgePositive,
  hideVariation = false,
}: KpiCardProps) {
  const renderBadge = () => {
    if (hideVariation) return null;

    if (customBadgeText !== undefined && customBadgeText !== null) {
      const badgeTone =
        customBadgePositive === null || customBadgePositive === undefined
          ? styles.badgeNeutral
          : customBadgePositive
            ? styles.badgePositive
            : styles.badgeNegative;
      return (
        <span className={`${styles.badge} ${badgeTone}`}>
          {customBadgeText}
        </span>
      );
    }

    if (variationPct === undefined) return null;

    if (variationPct === null) {
      return (
        <span className={`${styles.badge} ${styles.badgeNeutral}`}>
          {formatVariation(null)}
        </span>
      );
    }

    const isZero = variationPct === 0;
    const isUp = variationPct > 0;
    const isGood = isZero ? null : invertSentiment ? !isUp : isUp;

    const badgeTone =
      isGood === null
        ? styles.badgeNeutral
        : isGood
          ? styles.badgePositive
          : styles.badgeNegative;

    return (
      <span className={`${styles.badge} ${badgeTone}`}>
        {!isZero &&
          (isUp ? (
            <LuTrendingUp size={13} aria-hidden="true" />
          ) : (
            <LuTrendingDown size={13} aria-hidden="true" />
          ))}
        {formatVariation(variationPct)}
      </span>
    );
  };

  return (
    <article className={styles.card}>
      <div className={styles.topRow}>
        <span className={styles.label}>{label}</span>
        <span className={`${styles.iconBox} ${styles[`tone_${tone}`]}`}>
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>

      <strong className={styles.value}>{value}</strong>

      <div className={styles.footer}>
        {renderBadge()}
        {(variationSuffix || subtitle) && (
          <span className={styles.subtitle}>
            {variationSuffix ?? subtitle}
          </span>
        )}
      </div>
    </article>
  );
}
