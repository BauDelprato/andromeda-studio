import { apiFetch, apiFetchVoid } from "./client";
import type { DiscountType, PaymentDiscount } from "@/features/payments/types/payment";

export interface DiscountPayload {
  name: string;
  type: DiscountType;
  discountAmount: number;
}

export function getDiscounts() {
  return apiFetch<PaymentDiscount[]>("/api/Discount");
}

export function createDiscount(payload: DiscountPayload) {
  return apiFetch<PaymentDiscount>("/api/Discount", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateDiscount(id: number, payload: DiscountPayload) {
  return apiFetch<PaymentDiscount>(`/api/Discount/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteDiscount(id: number) {
  return apiFetchVoid(`/api/Discount/${id}`, {
    method: "DELETE",
  });
}

export function toggleDiscount(id: number) {
  return apiFetch<PaymentDiscount>(`/api/Discount/${id}/toggle`, {
    method: "PUT",
  });
}