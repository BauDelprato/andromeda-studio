import { LuBuilding2, LuChevronLeft, LuChevronRight, LuRefreshCw } from "react-icons/lu";
import type { Agency } from "@/api/agencyApi";
import { MONTH_OPTIONS, PERIOD_OPTIONS } from "../constants/chartPalette";
import type { DashboardPeriod } from "../types/adminDashboard";
import {
  getTodayBusinessDateString,
  isAtCurrentPeriod,
} from "../utils/dashboardFormatters";
import styles from "./PeriodControls.module.css";

interface PeriodControlsProps {
  period: DashboardPeriod;
  onPeriodChange: (period: DashboardPeriod) => void;
  referenceDate: string;
  onReferenceDateChange: (date: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
  agencies: Agency[];
  agencyId: number | null;
  onAgencyChange: (agencyId: number | null) => void;
  isLoading: boolean;
  onReload: () => void;
}

export function PeriodControls({
  period,
  onPeriodChange,
  referenceDate,
  onReferenceDateChange,
  onPrevious,
  onNext,
  onToday,
  agencies,
  agencyId,
  onAgencyChange,
  isLoading,
  onReload,
}: PeriodControlsProps) {
  const [yearStr, monthStr] = referenceDate.split("-");
  const selectedYear = Number(yearStr);
  const selectedMonth = Number(monthStr);
  const currentYear = Number(getTodayBusinessDateString().slice(0, 4));
  const atCurrent = isAtCurrentPeriod(referenceDate, period);

  const yearOptions = Array.from(
    { length: 7 },
    (_, idx) => currentYear + 1 - idx,
  );
  if (!yearOptions.includes(selectedYear)) {
    yearOptions.push(selectedYear);
    yearOptions.sort((a, b) => b - a);
  }

  return (
    <section className={styles.controlsBar} aria-label="Filtros del dashboard">
      <div className={styles.leftGroup}>
        <div className={styles.segmented} role="tablist" aria-label="Agrupación de tiempo">
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={period === option.value}
              className={`${styles.segmentBtn} ${period === option.value ? styles.segmentActive : ""}`}
              onClick={() => onPeriodChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        {period !== "all" && (
          <div className={styles.dateStepper}>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={onPrevious}
              aria-label="Período anterior"
              title="Período anterior"
            >
              <LuChevronLeft size={16} />
            </button>

            {(period === "day" || period === "week") && (
              <input
                type="date"
                className={styles.inputControl}
                value={referenceDate}
                onChange={(e) => {
                  if (e.target.value) onReferenceDateChange(e.target.value);
                }}
                aria-label="Fecha de referencia"
              />
            )}

            {period === "month" && (
              <div className={styles.selectPair}>
                <select
                  className={styles.inputControl}
                  value={selectedMonth}
                  onChange={(e) => {
                    const m = String(Number(e.target.value)).padStart(2, "0");
                    onReferenceDateChange(`${selectedYear}-${m}-01`);
                  }}
                  aria-label="Mes"
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <select
                  className={styles.inputControl}
                  value={selectedYear}
                  onChange={(e) => {
                    const m = String(selectedMonth).padStart(2, "0");
                    onReferenceDateChange(`${e.target.value}-${m}-01`);
                  }}
                  aria-label="Año"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {period === "year" && (
              <select
                className={styles.inputControl}
                value={selectedYear}
                onChange={(e) => onReferenceDateChange(`${e.target.value}-01-01`)}
                aria-label="Año"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              className={styles.iconBtn}
              onClick={onNext}
              aria-label="Período siguiente"
              title="Período siguiente"
            >
              <LuChevronRight size={16} />
            </button>

            {!atCurrent && (
              <button
                type="button"
                className={styles.todayBtn}
                onClick={onToday}
              >
                Hoy
              </button>
            )}
          </div>
        )}
      </div>

      <div className={styles.rightGroup}>
        {agencies.length > 0 && (
          <label className={styles.agencySelectWrap}>
            <LuBuilding2 size={15} className={styles.agencyIcon} aria-hidden="true" />
            <select
              className={styles.agencySelect}
              value={agencyId === null ? "all" : String(agencyId)}
              onChange={(e) =>
                onAgencyChange(e.target.value === "all" ? null : Number(e.target.value))
              }
              aria-label="Filtrar por sucursal"
            >
              <option value="all">Todas las sucursales</option>
              {agencies.map((agency) => (
                <option key={agency.id} value={String(agency.id)}>
                  {agency.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="button"
          className={styles.refreshBtn}
          onClick={onReload}
          disabled={isLoading}
          aria-label="Actualizar datos"
          title="Actualizar datos"
        >
          <LuRefreshCw
            size={15}
            className={isLoading ? styles.spinning : undefined}
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
}
