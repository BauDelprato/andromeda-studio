import { apiFetch } from "./client";
import type { CrewLevel } from "@/features/crews/types/crew";

export interface Price {
  id: number;
  type: number;
  crewLevel: CrewLevel | null;
  amount: number;
  createdAt: string;
  validFrom: string;
  validTo: string | null;
}

export interface CreateCrewPriceRequest {
  type: 1;
  crewLevel: CrewLevel;
  amount: number;
  validFrom: string;
  validTo: string;
}

export interface CreateRegistrationPriceRequest {
  type: 0;
  crewLevel: null;
  amount: number;
  validFrom: string;
  validTo: string;
}

export interface UpdatePriceRequest {
  amount: number;
  validTo: string;
}

export function getPrices() {
  return apiFetch<Price[]>("/api/Price");
}

export function createCrewPrice(data: CreateCrewPriceRequest) {
  return apiFetch<Price>("/api/Price", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function createRegistrationPrice(
  data: CreateRegistrationPriceRequest
) {
  return apiFetch<Price>("/api/Price", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateCrewPrice(
  id: number,
  data: UpdatePriceRequest
) {
  return apiFetch<Price>(`/api/Price/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function updateRegistrationPrice(
  id: number,
  data: UpdatePriceRequest
) {
  return apiFetch<Price>(`/api/Price/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}
