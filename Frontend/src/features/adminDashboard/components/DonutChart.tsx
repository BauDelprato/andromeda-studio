import { useMemo, useState } from "react";
import type { CategoryBreakdownItem } from "../types/adminDashboard";
import { formatCurrency, formatPercent } from "../utils/dashboardFormatters";
import styles from "./DonutChart.module.css";

interface DonutChartProps {
  title: string;
  subtitle: string;
  items: CategoryBreakdownItem[];
  palette: string[];
  emptyMessage: string;
  centerLabel: string;
}

interface ChartSlice {
  item: CategoryBreakdownItem;
  color: string;
  dashLength: number;
  dashOffset: number;
  ratio: number;
}

const RADIUS = 74;
const STROKE_WIDTH = 24;
const SIZE = 200;
const CENTER = SIZE / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const MAX_VISIBLE_SLICES = 7;

function groupSmallCategories(items: CategoryBreakdownItem[]): CategoryBreakdownItem[] {
  if (items.length <= MAX_VISIBLE_SLICES) return items;

  const head = items.slice(0, MAX_VISIBLE_SLICES - 1);
  const tail = items.slice(MAX_VISIBLE_SLICES - 1);
  const otherAmount = tail.reduce((acc, i) => acc + i.amount, 0);
  const otherCount = tail.reduce((acc, i) => acc + i.transactionCount, 0);
  const total = items.reduce((acc, i) => acc + i.amount, 0);

  return [
    ...head,
    {
      categoryId: -1,
      categoryName: `Otras (${tail.length})`,
      amount: otherAmount,
      percentage: total > 0 ? Math.round((otherAmount / total) * 1000) / 10 : 0,
      transactionCount: otherCount,
    },
  ];
}

export function DonutChart({
  title,
  subtitle,
  items,
  palette,
  emptyMessage,
  centerLabel,
}: DonutChartProps) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const groupedItems = useMemo(() => groupSmallCategories(items), [items]);
  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + item.amount, 0),
    [items],
  );

  const slices = useMemo<ChartSlice[]>(() => {
    if (totalAmount <= 0) return [];

    let offsetAcc = 0;
    return groupedItems.map((item, idx) => {
      const ratio = item.amount / totalAmount;
      const dashLength = ratio * CIRCUMFERENCE;
      const slice: ChartSlice = {
        item,
        color: palette[idx % palette.length],
        dashLength,
        dashOffset: -offsetAcc,
        ratio,
      };
      offsetAcc += dashLength;
      return slice;
    });
  }, [groupedItems, palette, totalAmount]);

  const activeSlice = useMemo(
    () => slices.find((s) => s.item.categoryId === hoveredId) ?? null,
    [slices, hoveredId],
  );

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <div>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>
      </header>

      {slices.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyRing} aria-hidden="true" />
          <p>{emptyMessage}</p>
        </div>
      ) : (
        <div className={styles.body}>
          <div className={styles.chartWrapper}>
            <svg
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className={styles.svg}
              role="img"
              aria-label={`${title}: total ${formatCurrency(totalAmount)}`}
            >
              <circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="none"
                stroke="var(--color-border)"
                strokeWidth={STROKE_WIDTH}
              />

              <g transform={`rotate(-90 ${CENTER} ${CENTER})`}>
                {slices.map((slice) => {
                  const isActive = hoveredId === slice.item.categoryId;
                  const isDimmed = hoveredId !== null && !isActive;

                  return (
                    <circle
                      key={slice.item.categoryId}
                      cx={CENTER}
                      cy={CENTER}
                      r={RADIUS}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={isActive ? STROKE_WIDTH + 5 : STROKE_WIDTH}
                      strokeDasharray={`${Math.max(0, slice.dashLength - (slices.length > 1 ? 1.5 : 0))} ${CIRCUMFERENCE}`}
                      strokeDashoffset={slice.dashOffset}
                      className={styles.slice}
                      opacity={isDimmed ? 0.35 : 1}
                      tabIndex={0}
                      aria-label={`${slice.item.categoryName}: ${formatCurrency(slice.item.amount)} (${formatPercent(slice.item.percentage)})`}
                      onMouseEnter={() => setHoveredId(slice.item.categoryId)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => setHoveredId(slice.item.categoryId)}
                      onBlur={() => setHoveredId(null)}
                    />
                  );
                })}
              </g>
            </svg>

            <div className={styles.centerContent} aria-live="polite">
              <span className={styles.centerCaption}>
                {activeSlice ? activeSlice.item.categoryName : centerLabel}
              </span>
              <strong className={styles.centerValue}>
                {formatCurrency(
                  activeSlice ? activeSlice.item.amount : totalAmount,
                )}
              </strong>
              <span className={styles.centerMeta}>
                {activeSlice
                  ? `${formatPercent(activeSlice.item.percentage)} · ${activeSlice.item.transactionCount} mov.`
                  : `${items.reduce((sum, i) => sum + i.transactionCount, 0)} mov.`}
              </span>
            </div>
          </div>

          <ul className={styles.legend}>
            {slices.map((slice) => {
              const isActive = hoveredId === slice.item.categoryId;

              return (
                <li
                  key={slice.item.categoryId}
                  className={`${styles.legendItem} ${isActive ? styles.legendItemActive : ""}`}
                  onMouseEnter={() => setHoveredId(slice.item.categoryId)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(slice.item.categoryId)}
                  onBlur={() => setHoveredId(null)}
                  tabIndex={0}
                >
                  <span
                    className={styles.swatch}
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <div className={styles.legendInfo}>
                    <span className={styles.legendName}>{slice.item.categoryName}</span>
                    <span className={styles.legendCount}>
                      {slice.item.transactionCount}{" "}
                      {slice.item.transactionCount === 1 ? "movimiento" : "movimientos"}
                    </span>
                  </div>
                  <div className={styles.legendNumbers}>
                    <strong className={styles.legendAmount}>
                      {formatCurrency(slice.item.amount)}
                    </strong>
                    <span className={styles.legendPct}>
                      {formatPercent(slice.item.percentage)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </article>
  );
}
