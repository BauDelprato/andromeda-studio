import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { getCashRegisters } from "@/api/cashRegisterApi";
import { getTransactions } from "@/api/transactionApi";

import { useCashRegisterAgency } from "../context/CashRegisterAgencyContext";

import type { CashRegister } from "../types/cashRegister";
import type { CashRegisterMonthRow } from "../types/cashRegisterHistory";

import {
  getAvailableYears,
  getRegisterDateKey,
  getRegisterDateParts,
} from "../utils/cashRegisterHistory";

const currentDate = new Date();

export function useCashRegisterMonthlyHistory() {
  const {
    selectedAgencyId,
    isLoadingAgencies,
    agencyError,
  } = useCashRegisterAgency();

  const [month, setMonth] = useState(currentDate.getMonth());
  const [year, setYear] = useState(currentDate.getFullYear());

  const [registers, setRegisters] = useState<CashRegister[]>([]);
  const [rows, setRows] = useState<CashRegisterMonthRow[]>([]);

  const [isLoadingRegisters, setIsLoadingRegisters] = useState(true);
  const [isLoadingRows, setIsLoadingRows] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  const loadSequence = useRef(0);

  const reloadRegisters = useCallback(async () => {
    const sequence = ++loadSequence.current;

    if (isLoadingAgencies) {
      setIsLoadingRegisters(true);
      return;
    }

    if (selectedAgencyId === null) {
      setRegisters([]);
      setRows([]);
      setError(
        agencyError ?? "Seleccioná una sucursal para consultar el historial."
      );
      setIsLoadingRegisters(false);
      return;
    }

    setIsLoadingRegisters(true);
    setRegisters([]);
    setRows([]);
    setError(null);

    try {
      const loadedRegisters = await getCashRegisters(selectedAgencyId);

      if (sequence === loadSequence.current) {
        setRegisters(loadedRegisters);
      }
    } catch {
      if (sequence !== loadSequence.current) return;

      setRegisters([]);
      setError("No se pudo cargar el historial de cajas.");
    } finally {
      if (sequence === loadSequence.current) {
        setIsLoadingRegisters(false);
      }
    }
  }, [selectedAgencyId, isLoadingAgencies, agencyError]);

  useEffect(() => {
    void reloadRegisters();
  }, [reloadRegisters]);

  const years = useMemo(
    () => getAvailableYears(registers),
    [registers]
  );

  const monthRegisters = useMemo(
    () =>
      registers
        .filter((register) => {
          const parts = getRegisterDateParts(register);

          return (
            register.agencyId === selectedAgencyId &&
            parts.month === month &&
            parts.year === year
          );
        })
        .sort((first, second) =>
          getRegisterDateKey(second).localeCompare(
            getRegisterDateKey(first)
          )
        ),
    [registers, selectedAgencyId, month, year]
  );

  useEffect(() => {
    let active = true;

    if (monthRegisters.length === 0) {
      setRows([]);
      setIsLoadingRows(false);
      return;
    }

    setIsLoadingRows(true);

    Promise.all(
      monthRegisters.map(async (register) => {
        const movements = await getTransactions({
          cashRegisterId: register.id,
        });

        const income = movements
          .filter((movement) => movement.type === 0)
          .reduce((sum, movement) => sum + movement.amount, 0);

        const expenses = movements
          .filter((movement) => movement.type === 1)
          .reduce((sum, movement) => sum + movement.amount, 0);

        return {
          id: register.id,
          register,
          income,
          expenses,
          finalBalance:
            register.closingBalance ??
            register.openingBalance + income - expenses,
        };
      })
    )
      .then((loaded) => {
        if (!active) return;

        setRows(loaded);
        setError(null);
      })
      .catch(() => {
        if (!active) return;

        setRows([]);
        setError(
          "No se pudieron calcular los totales de cada caja."
        );
      })
      .finally(() => {
        if (active) {
          setIsLoadingRows(false);
        }
      });

    return () => {
      active = false;
    };
  }, [monthRegisters, retry]);

  return {
    month,
    year,
    years,
    setMonth,
    setYear,
    rows,
    isLoading:
      isLoadingAgencies ||
      isLoadingRegisters ||
      isLoadingRows,
    error: error ?? agencyError,
    reload: () =>
      registers.length === 0
        ? void reloadRegisters()
        : setRetry((count) => count + 1),
  };
}