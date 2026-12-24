import { apiFetch } from "./client";

export interface Agency {
  id: number;
  name: string;
}

export function getAgencies() {
  return apiFetch<Agency[]>("/api/Agency");
}