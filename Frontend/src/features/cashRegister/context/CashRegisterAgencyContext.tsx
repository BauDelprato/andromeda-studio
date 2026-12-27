import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { getAgencies, type Agency } from "@/api/agencyApi";

import {
  getSelectedCashRegisterAgencyId,
  saveSelectedCashRegisterAgencyId,
} from "../utils/cashRegisterAgencyStorage";

interface CashRegisterAgencyContextValue {
  agencies: Agency[];
  selectedAgency: Agency | null;
  selectedAgencyId: number | null;
  setSelectedAgencyId: (agencyId: number) => void;
  isLoadingAgencies: boolean;
  agencyError: string | null;
}

const CashRegisterAgencyContext =
  createContext<CashRegisterAgencyContextValue | null>(null);

export function CashRegisterAgencyProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [agencies, setAgencies] = useState<Agency[]>([]);

  const [selectedAgencyId, setSelectedAgencyIdState] =
    useState<number | null>(getSelectedCashRegisterAgencyId);

  const [isLoadingAgencies, setIsLoadingAgencies] = useState(true);
  const [agencyError, setAgencyError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    async function loadAgencies() {
      setIsLoadingAgencies(true);
      setAgencyError(null);

      try {
        const loadedAgencies = await getAgencies();

        if (!isCurrent) return;

        setAgencies(loadedAgencies);

        const savedAgencyId = getSelectedCashRegisterAgencyId();

        const nextAgencyId = loadedAgencies.some(
          (agency) => agency.id === savedAgencyId
        )
          ? savedAgencyId
          : loadedAgencies[0]?.id ?? null;

        setSelectedAgencyIdState(nextAgencyId);

        saveSelectedCashRegisterAgencyId(nextAgencyId);

        if (nextAgencyId === null) {
          setAgencyError("No hay sucursales disponibles.");
        }
      } catch {
        if (!isCurrent) return;

        setAgencies([]);
        setSelectedAgencyIdState(null);
        setAgencyError("No se pudieron cargar las sucursales.");
      } finally {
        if (isCurrent) {
          setIsLoadingAgencies(false);
        }
      }
    }

    void loadAgencies();

    return () => {
      isCurrent = false;
    };
  }, []);

  const setSelectedAgencyId = useCallback(
    (agencyId: number) => {
      if (!agencies.some((agency) => agency.id === agencyId)) return;

      setSelectedAgencyIdState(agencyId);
      saveSelectedCashRegisterAgencyId(agencyId);
    },
    [agencies]
  );

  const selectedAgency =
    agencies.find((agency) => agency.id === selectedAgencyId) ?? null;

  const value = useMemo<CashRegisterAgencyContextValue>(
    () => ({
      agencies,
      selectedAgency,
      selectedAgencyId,
      setSelectedAgencyId,
      isLoadingAgencies,
      agencyError,
    }),
    [
      agencies,
      selectedAgency,
      selectedAgencyId,
      setSelectedAgencyId,
      isLoadingAgencies,
      agencyError,
    ]
  );

  return (
    <CashRegisterAgencyContext.Provider value={value}>
      {children}
    </CashRegisterAgencyContext.Provider>
  );
}

export function useCashRegisterAgency() {
  const context = useContext(CashRegisterAgencyContext);

  if (!context) {
    throw new Error(
      "useCashRegisterAgency debe utilizarse dentro de CashRegisterAgencyProvider."
    );
  }

  return context;
}