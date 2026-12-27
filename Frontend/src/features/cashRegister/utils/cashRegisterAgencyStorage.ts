export const CASH_REGISTER_AGENCY_STORAGE_KEY =
  "andromeda_cash_register_agency_id";

export function getSelectedCashRegisterAgencyId(): number | null {
  if (typeof window === "undefined") return null;

  const storedValue = window.localStorage.getItem(
    CASH_REGISTER_AGENCY_STORAGE_KEY
  );

  if (!storedValue) return null;

  const agencyId = Number(storedValue);

  return Number.isSafeInteger(agencyId) && agencyId > 0
    ? agencyId
    : null;
}

export function saveSelectedCashRegisterAgencyId(
  agencyId: number | null
) {
  if (typeof window === "undefined") return;

  if (agencyId === null) {
    window.localStorage.removeItem(CASH_REGISTER_AGENCY_STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(
    CASH_REGISTER_AGENCY_STORAGE_KEY,
    String(agencyId)
  );
}