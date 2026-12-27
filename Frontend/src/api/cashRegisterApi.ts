import { apiFetch, apiFetchVoid } from "./client";
import type { CashRegister } from "../features/cashRegister/types/cashRegister";

export function getCashRegisters(agencyId?: number) {
  const query = agencyId === undefined ? "" : `?agencyId=${agencyId}`;
  return apiFetch<CashRegister[]>(`/api/CashRegister${query}`);
}

export function getCashRegisterBusinessDate() {
  return apiFetch<string>("/api/CashRegister/business-date");
}

export function getCashRegister(id: number) {
  return apiFetch<CashRegister>(`/api/CashRegister/${id}`);
}

export function createCashRegister(agencyId: number) {
  return apiFetch<CashRegister>("/api/CashRegister", {
    method: "POST",
    body: JSON.stringify({ agencyId }),
  });
}

export function closeCashRegister(id: number) {
  return apiFetch<CashRegister>(`/api/CashRegister/${id}/close`, {
    method: "POST",
  });
}

export function updateCashRegister(
  id: number,
  request: UpdateCashRegisterRequest
) {
  return apiFetch<CashRegister>(`/api/CashRegister/${id}`, {
    method: "PATCH",
    body: JSON.stringify(request),
  });
}

export function deleteCashRegister(id: number) {
  return apiFetchVoid(`/api/CashRegister/${id}`, {
    method: "DELETE",
  });
}

export interface UpdateCashRegisterRequest {
  date?: string;
  openedAt?: string;
  closedAt?: string | null;
  openingBalance?: number;
}