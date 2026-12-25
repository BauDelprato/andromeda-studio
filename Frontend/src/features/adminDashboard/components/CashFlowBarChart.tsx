import { useMemo, useState } from "react";
import { SERIES_COLORS } from "../constants/chartPalette";
import type { SeriesGranularity, TimeSeriesPoint } from "../types/adminDashboard";
import {
  formatCompactCurrency,
  formatCurrency,
} from "../utils/dashboardFormatters";
import styles from "./CashFlowBarChart.module.css";

type ChartViewMode = "both" | "income" | "net";

interface CashFlowBarChartProps {
  title: string;
  subtitle: string;
  series: TimeSeriesPoint[];
  granularity: SeriesGranularity;
  averageDailyIncome?: number | null;
}

const VIEW_MODES: { value: ChartViewMode; label: string }[] = [
  { value: "both", label: "Ingresos vs Egresos" },
  { value: "income", label: "Solo Ingresos" },
  { value: "net", label: "Resultado Neto" },
];

const SVG_HEIGHT = 270;
const PADDING = { top: 24, right: 16, bottom: 38, left: 66 };
const PLOT_HEIGHT = SVG_HEIGHT - PADDING.top - PADDING.bottom;

function computeNiceMax(rawMax: number): number {
  if (rawMax <= 0) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const normalized = rawMax / magnitude;
  let nice: number;
  if (normalized <= 1) nice = 1;
  else if (normalized <= 2) nice = 2;
  else if (normalized <= 2.5) nice = 2.5;
  else if (normalized <= 5) nice = 5;
  else nice = 10;
  return nice * magnitude;
}

export function CashFlowBarChart({
  title,
  subtitle,
  series,
  granularity,
  averageDailyIncome,
}: CashFlowBarChartProps) {
  const [mode, setMode] = useState<ChartViewMode>("both");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const hasData = useMemo(
    () => series.some((point) => point.income > 0 || point.expenses > 0),
    [series],
  );

  // Dimensionado del área horizontal para garantizar barras legibles incluso con 31 días
  const slotWidth = series.length > 20 ? 30 : series.length > 10 ? 52 : 76;
  const chartWidth = Math.max(640, PADDING.left + PADDING.right + series.length * slotWidth);
  const plotWidth = chartWidth - PADDING.left - PADDING.right;
  const stepX = series.length > 0 ? plotWidth / series.length : plotWidth;

  const { maxVal, minVal, zeroY, yTicks } = useMemo(() => {
    if (mode === "net") {
      const maxPos = Math.max(0, ...series.map((p) => p.net));
      const maxNeg = Math.max(0, ...series.map((p) => Math.abs(Math.min(0, p.net))));
      const nicePos = computeNiceMax(maxPos === 0 && maxNeg === 0 ? 1000 : Math.max(maxPos, maxNeg * 0.25));
      const niceNeg = maxNeg > 0 ? computeNiceMax(maxNeg) : 0;
      const span = nicePos + niceNeg;
      const zY = PADDING.top + (nicePos / span) * PLOT_HEIGHT;

      const ticks: number[] = [nicePos, nicePos / 2, 0];
      if (niceNeg > 0) {
        ticks.push(-niceNeg / 2, -niceNeg);
      }

      return { maxVal: nicePos, minVal: -niceNeg, zeroY: zY, yTicks: ticks };
    }

    const values =
      mode === "income"
        ? series.map((p) => p.income)
        : series.flatMap((p) => [p.income, p.expenses]);

    if (mode === "income" && averageDailyIncome && averageDailyIncome > 0) {
      values.push(averageDailyIncome);
    }

    const max = computeNiceMax(Math.max(0, ...values));
    const ticks = [max, max * 0.75, max * 0.5, max * 0.25, 0];
    return { maxVal: max, minVal: 0, zeroY: PADDING.top + PLOT_HEIGHT, yTicks: ticks };
  }, [series, mode, averageDailyIncome]);

  const toY = (value: number) => {
    const span = maxVal - minVal || 1;
    return PADDING.top + ((maxVal - value) / span) * PLOT_HEIGHT;
  };

  const labelInterval = series.length > 24 ? 2 : 1;
  const activePoint = hoveredIndex !== null ? series[hoveredIndex] : null;
  const showAverageLine =
    mode === "income" &&
    granularity === "day" &&
    averageDailyIncome !== null &&
    averageDailyIncome !== undefined &&
    averageDailyIncome > 0;

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <div>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>

        <div className={styles.controls}>
          <div className={styles.modeSwitch} role="group" aria-label="Tipo de gráfico">
            {VIEW_MODES.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`${styles.modeBtn} ${mode === option.value ? styles.modeBtnActive : ""}`}
                onClick={() => setMode(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className={styles.legendRow}>
        {mode !== "net" && (
          <span className={styles.legendItem}>
            <i style={{ backgroundColor: SERIES_COLORS.income }} />
            Ingresos
          </span>
        )}
        {mode === "both" && (
          <span className={styles.legendItem}>
            <i style={{ backgroundColor: SERIES_COLORS.expense }} />
            Egresos
          </span>
        )}
        {mode === "net" && (
          <>
            <span className={styles.legendItem}>
              <i style={{ backgroundColor: SERIES_COLORS.netPositive }} />
              Saldo positivo
            </span>
            <span className={styles.legendItem}>
              <i style={{ backgroundColor: SERIES_COLORS.netNegative }} />
              Saldo negativo
            </span>
          </>
        )}
        {showAverageLine && (
          <span className={styles.legendItem}>
            <i className={styles.dashedSwatch} />
            Promedio diario ({formatCurrency(averageDailyIncome!)})
          </span>
        )}
        <span className={styles.legendItem}>
          <i className={styles.dotSwatch} style={{ backgroundColor: SERIES_COLORS.peak }} />
          Pico
        </span>
        <span className={styles.legendItem}>
          <i className={styles.dotSwatch} style={{ backgroundColor: SERIES_COLORS.slow }} />
          Flojo
        </span>
      </div>

      {!hasData ? (
        <div className={styles.emptyState}>
          <p>No se registraron movimientos de caja en el período seleccionado.</p>
        </div>
      ) : (
        <div className={styles.canvasWrap}>
          <div className={styles.scrollArea}>
            <svg
              viewBox={`0 0 ${chartWidth} ${SVG_HEIGHT}`}
              className={styles.svg}
              style={{ minWidth: series.length > 20 ? `${chartWidth}px` : "100%" }}
              role="img"
              aria-label={title}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Líneas horizontales y etiquetas del eje Y */}
              {yTicks.map((tick) => {
                const y = toY(tick);
                const isZero = tick === 0;
                return (
                  <g key={tick}>
                    <line
                      x1={PADDING.left}
                      x2={chartWidth - PADDING.right}
                      y1={y}
                      y2={y}
                      stroke={isZero ? "#d6dbe5" : SERIES_COLORS.grid}
                      strokeWidth={isZero ? 1.4 : 1}
                    />
                    <text
                      x={PADDING.left - 10}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill={SERIES_COLORS.axisText}
                    >
                      {formatCompactCurrency(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Línea de promedio diario */}
              {showAverageLine && (
                <line
                  x1={PADDING.left}
                  x2={chartWidth - PADDING.right}
                  y1={toY(averageDailyIncome!)}
                  y2={toY(averageDailyIncome!)}
                  stroke={SERIES_COLORS.avgLine}
                  strokeWidth={1.6}
                  strokeDasharray="6 4"
                />
              )}

              {/* Barras y áreas de hover */}
              {series.map((point, index) => {
                const slotStart = PADDING.left + index * stepX;
                const centerX = slotStart + stepX / 2;
                const isHovered = hoveredIndex === index;

                const singleBarWidth = Math.min(34, Math.max(8, stepX * 0.54));
                const pairedBarWidth = Math.min(18, Math.max(5, stepX * 0.31));
                const pairGap = 3;

                const incomeY = toY(point.income);
                const incomeH = Math.max(0, zeroY - incomeY);
                const expenseY = toY(point.expenses);
                const expenseH = Math.max(0, zeroY - expenseY);

                const netY = point.net >= 0 ? toY(point.net) : zeroY;
                const netH = Math.abs(toY(point.net) - zeroY);

                const markerY =
                  mode === "net"
                    ? Math.min(netY, zeroY) - 9
                    : mode === "income"
                      ? incomeY - 9
                      : Math.min(incomeY, expenseY) - 9;

                const showLabel =
                  index % labelInterval === 0 ||
                  index === series.length - 1 ||
                  point.isPeak ||
                  isHovered;

                return (
                  <g
                    key={point.key}
                    className={styles.barGroup}
                    onMouseEnter={() => setHoveredIndex(index)}
                    onFocus={() => setHoveredIndex(index)}
                    tabIndex={0}
                    aria-label={`${point.fullLabel}: Ingresos ${formatCurrency(point.income)}, Egresos ${formatCurrency(point.expenses)}, Neto ${formatCurrency(point.net)}`}
                  >
                    {/* Banda de resaltado suave */}
                    <rect
                      x={slotStart}
                      y={PADDING.top}
                      width={stepX}
                      height={PLOT_HEIGHT}
                      fill={isHovered ? "rgba(99, 29, 130, 0.06)" : "transparent"}
                      rx={4}
                    />

                    {mode === "both" && (
                      <>
                        {incomeH > 0 && (
                          <rect
                            x={centerX - pairedBarWidth - pairGap / 2}
                            y={incomeY}
                            width={pairedBarWidth}
                            height={Math.max(2, incomeH)}
                            rx={Math.min(4, pairedBarWidth / 2)}
                            fill={SERIES_COLORS.income}
                            opacity={hoveredIndex === null || isHovered ? 0.92 : 0.45}
                          />
                        )}
                        {expenseH > 0 && (
                          <rect
                            x={centerX + pairGap / 2}
                            y={expenseY}
                            width={pairedBarWidth}
                            height={Math.max(2, expenseH)}
                            rx={Math.min(4, pairedBarWidth / 2)}
                            fill={SERIES_COLORS.expense}
                            opacity={hoveredIndex === null || isHovered ? 0.85 : 0.4}
                          />
                        )}
                      </>
                    )}

                    {mode === "income" && incomeH > 0 && (
                      <rect
                        x={centerX - singleBarWidth / 2}
                        y={incomeY}
                        width={singleBarWidth}
                        height={Math.max(2, incomeH)}
                        rx={Math.min(5, singleBarWidth / 2)}
                        fill={
                          point.isPeak
                            ? SERIES_COLORS.peak
                            : point.isSlow
                              ? SERIES_COLORS.slow
                              : SERIES_COLORS.income
                        }
                        opacity={hoveredIndex === null || isHovered ? 0.95 : 0.45}
                      />
                    )}

                    {mode === "net" && netH > 0 && (
                      <rect
                        x={centerX - singleBarWidth / 2}
                        y={netY}
                        width={singleBarWidth}
                        height={Math.max(2, netH)}
                        rx={Math.min(5, singleBarWidth / 2)}
                        fill={
                          point.net >= 0
                            ? SERIES_COLORS.netPositive
                            : SERIES_COLORS.netNegative
                        }
                        opacity={hoveredIndex === null || isHovered ? 0.92 : 0.45}
                      />
                    )}

                    {/* Indicadores de día pico y día flojo */}
                    {point.isPeak && (
                      <circle
                        cx={centerX}
                        cy={Math.max(10, markerY)}
                        r={4}
                        fill={SERIES_COLORS.peak}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    )}
                    {point.isSlow && !point.isPeak && (
                      <circle
                        cx={centerX}
                        cy={Math.max(10, markerY)}
                        r={4}
                        fill={SERIES_COLORS.slow}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    )}

                    {showLabel && (
                      <text
                        x={centerX}
                        y={SVG_HEIGHT - 12}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={isHovered || point.isPeak ? 700 : 500}
                        fill={
                          isHovered
                            ? "var(--color-primary)"
                            : point.isPeak
                              ? SERIES_COLORS.peak
                              : SERIES_COLORS.axisText
                        }
                      >
                        {point.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {activePoint && (
            <div className={styles.tooltipBar} role="status" aria-live="polite">
              <div className={styles.tooltipHeader}>
                <strong>{activePoint.fullLabel}</strong>
                {activePoint.isPeak && (
                  <span className={`${styles.badge} ${styles.badgePeak}`}>Pico</span>
                )}
                {activePoint.isSlow && (
                  <span className={`${styles.badge} ${styles.badgeSlow}`}>Flojo</span>
                )}
              </div>
              <div className={styles.tooltipMetrics}>
                <span>
                  Ingresos:{" "}
                  <strong className={styles.incomeText}>
                    {formatCurrency(activePoint.income)}
                  </strong>
                </span>
                <span>
                  Egresos:{" "}
                  <strong className={styles.expenseText}>
                    {formatCurrency(activePoint.expenses)}
                  </strong>
                </span>
                <span>
                  Neto:{" "}
                  <strong
                    className={
                      activePoint.net >= 0 ? styles.incomeText : styles.expenseText
                    }
                  >
                    {formatCurrency(activePoint.net)}
                  </strong>
                </span>
                <span className={styles.txCount}>
                  {activePoint.transactionCount} mov.
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
