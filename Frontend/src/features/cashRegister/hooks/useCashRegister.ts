import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createCashRegister,
  getCashRegisters,
  getCashRegisterBusinessDate,
  closeCashRegister,
} from "@/api/cashRegisterApi";
import { createCategory, getCategories } from "@/api/categoryApi";
import { createTransaction, getTransactions } from "@/api/transactionApi";
import { useCashRegisterAgency } from "../context/CashRegisterAgencyContext";

import type {
  CashCategory,
  CashMovement,
  CashRegister,
  CashSession,
  CashSummary,
  CreateCashCategoryRequest,
  CreateCashMovementRequest,
} from "../types/cashRegister";

function toSession(register: CashRegister | null): CashSession {
  return {
    id: register?.id ?? null,
    date: register?.date ?? null,
    isOpen: register !== null && register.closedAt === null,
    openedAt: register?.openedAt ?? null,
    openingAmount: register?.openingBalance ?? 0,
    closingAmount: register?.closingBalance ?? null,
  };
}

export function useCashRegister() {
  const {
    selectedAgencyId,
    isLoadingAgencies,
    agencyError,
  } = useCashRegisterAgency();

  const [session, setSession] = useState<CashSession>(toSession(null));
  const [movements, setMovements] = useState<CashMovement[]>([]);
  const [categories, setCategories] = useState<CashCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadedAgencyId, setLoadedAgencyId] = useState<number | null>(null);

  const loadSequence = useRef(0);

  const reload = useCallback(async () => {
    const sequence = ++loadSequence.current;

    if (isLoadingAgencies) {
      setLoadedAgencyId(null);
      setIsLoading(true);
      return;
    }

    if (selectedAgencyId === null) {
      setLoadedAgencyId(null);
      setSession(toSession(null));
      setMovements([]);
      setCategories([]);
      setError(
        agencyError ?? "Seleccioná una sucursal para consultar la caja."
      );
      setIsLoading(false);
      return;
    }

    setLoadedAgencyId(null);
    setIsLoading(true);
    setError(null);

    try {
      const [registers, loadedCategories, businessDate] = await Promise.all([
        getCashRegisters(selectedAgencyId),
        getCategories(),
        getCashRegisterBusinessDate(),
      ]);

      if (sequence !== loadSequence.current) return;

      const register =
        registers.find((item) => item.closedAt === null) ??
        registers.find((item) => item.date === businessDate) ??
        null;

      const loadedMovements = register
        ? await getTransactions({ cashRegisterId: register.id })
        : [];

      if (sequence !== loadSequence.current) return;

      setLoadedAgencyId(selectedAgencyId);
      setSession(toSession(register));
      setMovements(loadedMovements);
      setCategories(
        loadedCategories.filter((category) => category.isActive)
      );
    } catch {
      if (sequence !== loadSequence.current) return;

      setLoadedAgencyId(null);
      setSession(toSession(null));
      setMovements([]);
      setCategories([]);
      setError(
        "No se pudo cargar la caja diaria. Verificá la conexión con el backend."
      );
    } finally {
      if (sequence === loadSequence.current) {
        setIsLoading(false);
      }
    }
  }, [selectedAgencyId, isLoadingAgencies, agencyError]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const summary = useMemo<CashSummary>(() => {
    const income = movements
      .filter((movement) => movement.type === 0)
      .reduce((sum, movement) => sum + movement.amount, 0);

    const expenses = movements
      .filter((movement) => movement.type === 1)
      .reduce((sum, movement) => sum + movement.amount, 0);

    return {
      income,
      expenses,
      balance:
        session.closingAmount ??
        session.openingAmount + income - expenses,
    };
  }, [movements, session.closingAmount, session.openingAmount]);

  async function performMutation(action: () => Promise<unknown>) {
    setError(null);

    try {
      await action();
      await reload();
    } catch (mutationError) {
      setError(
        mutationError instanceof Error
          ? mutationError.message
          : "Ocurrió un error inesperado."
      );

      throw mutationError;
    }
  }

  function openSession() {
    if (selectedAgencyId === null) {
      throw new Error("Seleccioná una sucursal antes de abrir la caja.");
    }

    return performMutation(() =>
      createCashRegister(selectedAgencyId)
    );
  }

  function closeSession() {
    const id = session.id;

    if (id === null || !session.isOpen) {
      throw new Error("No hay una caja abierta para cerrar.");
    }

    return performMutation(() => closeCashRegister(id));
  }

  function addMovement(request: CreateCashMovementRequest) {
    if (!session.isOpen) {
      throw new Error("Abrí la caja antes de registrar movimientos.");
    }

    if (selectedAgencyId === null) {
      throw new Error(
        "Seleccioná una sucursal antes de registrar movimientos."
      );
    }

    return performMutation(() =>
      createTransaction({
        ...request,
        agencyId: selectedAgencyId,
      })
    );
  }

  function addCategory(request: CreateCashCategoryRequest) {
    return performMutation(() => createCategory(request));
  }

  return {
    session,
    movements,
    categories,
    summary,
    loadedAgencyId,
    isLoading:
      isLoading ||
      isLoadingAgencies ||
      (selectedAgencyId !== null &&
        loadedAgencyId !== selectedAgencyId),
    error: error ?? agencyError,
    reload,
    canOpen:
      selectedAgencyId !== null &&
      loadedAgencyId === selectedAgencyId &&
      !session.isOpen,
    openSession,
    closeSession,
    addMovement,
    addCategory,
  };
}