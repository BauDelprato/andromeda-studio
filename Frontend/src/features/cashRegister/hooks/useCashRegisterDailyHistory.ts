import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCashRegisters } from "@/api/cashRegisterApi";
import { getTransactions } from "@/api/transactionApi";
import { useCashRegisterAgency } from "../context/CashRegisterAgencyContext";
import type { CashMovement, CashRegister } from "../types/cashRegister";

import {
  buildDateKey,
  getAvailableYears,
  getDaysInMonth,
  getRegisterDateKey,
} from "../utils/cashRegisterHistory";

const currentDate = new Date();

export function useCashRegisterDailyHistory() {
  const {
    selectedAgencyId,
    isLoadingAgencies,
    agencyError,
  } = useCashRegisterAgency();

  const [day, setDay] = useState(currentDate.getDate());
  const [month, setMonth] = useState(currentDate.getMonth());
  const [year, setYear] = useState(currentDate.getFullYear());

  const [registers, setRegisters] = useState<CashRegister[]>([]);
  const [movements, setMovements] = useState<CashMovement[]>([]);

  const [isLoadingRegisters, setIsLoadingRegisters] = useState(true);
  const [isLoadingMovements, setIsLoadingMovements] = useState(false);

  const [registersError, setRegistersError] = useState<string | null>(null);
  const [movementsError, setMovementsError] = useState<string | null>(null);

  const [movementsRetry, setMovementsRetry] = useState(0);

  const loadSequence = useRef(0);

  const reloadRegisters = useCallback(async () => {
    const sequence = ++loadSequence.current;

    if (isLoadingAgencies) {
      setIsLoadingRegisters(true);
      return;
    }

    if (selectedAgencyId === null) {
      setRegisters([]);
      setRegistersError(
        agencyError ?? "Seleccioná una sucursal para consultar el historial."
      );
      setIsLoadingRegisters(false);
      return;
    }

    setIsLoadingRegisters(true);
    setRegisters([]);
    setRegistersError(null);

    try {
      const loadedRegisters = await getCashRegisters(selectedAgencyId);

      if (sequence === loadSequence.current) {
        setRegisters(loadedRegisters);
      }
    } catch {
      if (sequence !== loadSequence.current) return;

      setRegisters([]);
      setRegistersError("No se pudo cargar el historial de cajas.");
    } finally {
      if (sequence === loadSequence.current) {
        setIsLoadingRegisters(false);
      }
    }
  }, [selectedAgencyId, isLoadingAgencies, agencyError]);

  useEffect(() => {
    void reloadRegisters();
  }, [reloadRegisters]);

  const daysInMonth = getDaysInMonth(year, month);
  const safeDay = Math.min(day, daysInMonth);

  const years = useMemo(
    () => getAvailableYears(registers),
    [registers]
  );

  const register = useMemo(() => {
    if (selectedAgencyId === null) return null;

    const key = buildDateKey(year, month, safeDay);

    return (
      registers.find(
        (item) =>
          item.agencyId === selectedAgencyId &&
          getRegisterDateKey(item) === key
      ) ?? null
    );
  }, [registers, selectedAgencyId, year, month, safeDay]);

  const registerId = register?.id ?? null;

  useEffect(() => {
    if (registerId === null) {
      setMovements([]);
      setIsLoadingMovements(false);
      setMovementsError(null);
      return;
    }

    let active = true;

    setIsLoadingMovements(true);
    setMovementsError(null);

    getTransactions({ cashRegisterId: registerId })
      .then((loaded) => {
        if (active) {
          setMovements(loaded);
        }
      })
      .catch(() => {
        if (!active) return;

        setMovements([]);
        setMovementsError(
          "No se pudieron cargar los movimientos del día."
        );
      })
      .finally(() => {
        if (active) {
          setIsLoadingMovements(false);
        }
      });

    return () => {
      active = false;
    };
  }, [registerId, movementsRetry]);

  return {
    day: safeDay,
    month,
    year,
    years,
    daysInMonth,
    setDay,
    setMonth,
    setYear,
    register,
    movements,
    isLoading:
      isLoadingAgencies ||
      isLoadingRegisters ||
      isLoadingMovements,
    error: registersError ?? movementsError ?? agencyError,
    reload: () =>
      registersError
        ? void reloadRegisters()
        : setMovementsRetry((count) => count + 1),
  };
}