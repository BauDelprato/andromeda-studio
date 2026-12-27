import { useCallback, useEffect, useState } from "react";
import { getAgencies, type Agency } from "@/api/agencyApi";
import { getDashboardStats } from "@/api/dashboardApi";
import { ApiError } from "@/api/client";
import type {
  DashboardPeriod,
  DashboardStatsResponse,
} from "../types/adminDashboard";
import {
  getTodayBusinessDateString,
  shiftReferenceDate,
} from "../utils/dashboardFormatters";

export function useAdminDashboard() {
  const [period, setPeriod] = useState<DashboardPeriod>("month");
  const [referenceDate, setReferenceDate] = useState<string>(() =>
    getTodayBusinessDateString(),
  );
  const [agencyId, setAgencyId] = useState<number | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAgencies()
      .then((list) => {
        if (active) setAgencies(list);
      })
      .catch(() => {
        // Las sucursales son un filtro opcional; si fallan, se mantiene "Todas las sucursales".
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    getDashboardStats(
      {
        period,
        referenceDate: period === "all" ? undefined : referenceDate,
        agencyId,
      },
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setStats(data);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;

        if (err instanceof ApiError && err.status === 403) {
          setError("No tenés permisos de administrador para ver estas estadísticas.");
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("No se pudieron cargar las estadísticas del dashboard.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [period, referenceDate, agencyId, reloadNonce]);

  const goPrevious = useCallback(() => {
    setReferenceDate((prev) => shiftReferenceDate(prev, period, -1));
  }, [period]);

  const goNext = useCallback(() => {
    setReferenceDate((prev) => shiftReferenceDate(prev, period, 1));
  }, [period]);

  const goToday = useCallback(() => {
    setReferenceDate(getTodayBusinessDateString());
  }, []);

  const reload = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  return {
    period,
    setPeriod,
    referenceDate,
    setReferenceDate,
    agencyId,
    setAgencyId,
    agencies,
    stats,
    isLoading,
    error,
    goPrevious,
    goNext,
    goToday,
    reload,
  };
}
