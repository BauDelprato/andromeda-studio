import { apiFetch } from "./client";
import type {
  DashboardStatsFilter,
  DashboardStatsResponse,
} from "@/features/adminDashboard/types/adminDashboard";

export function getDashboardStats(
  filter: DashboardStatsFilter,
  signal?: AbortSignal,
): Promise<DashboardStatsResponse> {
  const query = new URLSearchParams();
  query.set("period", filter.period);

  if (filter.referenceDate) {
    query.set("referenceDate", filter.referenceDate);
  }

  if (filter.agencyId !== null && filter.agencyId !== undefined) {
    query.set("agencyId", String(filter.agencyId));
  }

  return apiFetch<DashboardStatsResponse>(
    `/api/Dashboard/stats?${query.toString()}`,
    { signal },
  );
}
