import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/Button/Button";
import { CurrencyInput } from "@/components/currencyinput/CurrencyInput";
import { Table } from "@/components/table/Table";
import type { TableColumn } from "@/components/table/types";

import { LEVEL_OPTIONS } from "../constants/crewLevelOptions";
import type { CrewLevel } from "../types/crew";

import {
  createCrewPrice,
  getPrices,
  updateCrewPrice,
  type Price,
} from "@/api/priceApi";

import styles from "./CrewTariffsPage.module.css";

interface CrewPriceRow {
  level: CrewLevel;
  label: string;
  currentPrice: Price | null;
}

type PricesByLevel = Record<CrewLevel, string>;

interface MonthBounds {
  validFrom: string;
  validTo: string;
  lastDay: string;
}

function getCurrentMonth(): string {
  const today = new Date();

  return `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}`;
}

function formatISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDisplayDate(value: string): string {
  const [year, month, day] = value.split("-");

  return `${day}/${month}/${year}`;
}

function getMonthBounds(monthValue: string): MonthBounds {
  const [year, month] = monthValue.split("-").map(Number);

  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const nextMonth = new Date(year, month, 1);

  return {
    validFrom: formatISODate(firstDay),
    validTo: formatISODate(nextMonth),
    lastDay: formatISODate(lastDay),
  };
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado.";
}

function findPriceForMonth(
  prices: Price[],
  level: CrewLevel,
  periodStart: string
): Price | null {
  const matchingPrices = prices
    .filter(
      (price) =>
        price.type === 1 &&
        price.crewLevel === level &&
        price.validFrom <= periodStart &&
        (!price.validTo || periodStart < price.validTo)
    )
    .sort((a, b) => b.validFrom.localeCompare(a.validFrom));

  return matchingPrices[0] ?? null;
}

export default function CrewTariffsPage() {
  const navigate = useNavigate();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());

  const [prices, setPrices] = useState<Price[]>([]);

  const [amounts, setAmounts] = useState<PricesByLevel>({
    0: "",
    1: "",
    2: "",
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const period = useMemo(
    () => getMonthBounds(selectedMonth),
    [selectedMonth]
  );

  const loadPrices = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const response = await getPrices();

      // PriceType.Crew = 1
      setPrices(response.filter((price) => price.type === 1));
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPrices();
  }, [loadPrices]);

  const rows: CrewPriceRow[] = useMemo(
    () =>
      LEVEL_OPTIONS.map((option) => ({
        level: option.value,
        label: option.label,
        currentPrice: findPriceForMonth(
          prices,
          option.value,
          period.validFrom
        ),
      })),
    [prices, period.validFrom]
  );

  // Cargar en los campos los precios correspondientes
  // al mes seleccionado.
  useEffect(() => {
    const nextAmounts = {} as PricesByLevel;

    rows.forEach((row) => {
      nextAmounts[row.level] = row.currentPrice
        ? String(row.currentPrice.amount)
        : "";
    });

    setAmounts(nextAmounts);
  }, [rows]);

  function updateAmount(level: CrewLevel, value: string) {
    setAmounts((current) => ({
      ...current,
      [level]: value,
    }));

    setSaveError(null);
    setSuccessMessage(null);
  }

  const columns: TableColumn<CrewPriceRow>[] = [
    {
      header: "Tipo de Crew",
      render: (row) => (
        <strong>{row.label}</strong>
      ),
    },
    {
      header: "Precio mensual",
      render: (row) => (
        <CurrencyInput
          label={`Importe de ${row.label}`}
          value={amounts[row.level]}
          disabled={isSaving}
          onChange={(value) => updateAmount(row.level, value)}
        />
      ),
    },
    {
      header: "Estado",
      render: (row) => (
        <span
          className={
            row.currentPrice
              ? styles.configured
              : styles.notConfigured
          }
        >
          {row.currentPrice ? "Configurado" : "Sin configurar"}
        </span>
      ),
    },
  ];

  async function handleSave() {
    setSaveError(null);
    setSuccessMessage(null);

    // Validar los tres importes antes de enviar información.
    const preparedPrices = LEVEL_OPTIONS.map((option) => {
      const rawAmount = amounts[option.value].trim();

      const amount = Number(
        rawAmount.replace(",", ".")
      );

      if (
        rawAmount === "" ||
        !Number.isFinite(amount) ||
        amount < 0 ||
        Math.round(amount * 100) !== amount * 100
      ) {
        throw new Error(
          `Ingresá un importe válido para ${option.label}.`
        );
      }

      return {
        level: option.value,
        label: option.label,
        amount,
      };
    });

    // Comprobar posibles períodos superpuestos
    // antes de guardar cualquiera de los tres precios.
    for (const item of preparedPrices) {
      const levelPrices = prices.filter(
        (price) =>
          price.type === 1 &&
          price.crewLevel === item.level
      );

      const overlappingPrices = levelPrices.filter(
        (price) =>
          price.validFrom < period.validTo &&
          (!price.validTo || price.validTo > period.validFrom)
      );

      const startingInsideMonth = overlappingPrices.find(
        (price) =>
          price.validFrom > period.validFrom &&
          price.validFrom < period.validTo
      );

      if (startingInsideMonth) {
        setSaveError(
          `El precio de ${item.label} tiene otro período que comienza dentro del mes seleccionado. No se realizaron cambios.`
        );
        return;
      }

      const startingThisMonth = overlappingPrices.filter(
        (price) => price.validFrom === period.validFrom
      );

      const startingBeforeMonth = overlappingPrices.filter(
        (price) => price.validFrom < period.validFrom
      );

      if (
        startingThisMonth.length > 1 ||
        startingBeforeMonth.length > 1 ||
        (startingThisMonth.length > 0 &&
          startingBeforeMonth.length > 0)
      ) {
        setSaveError(
          `Hay períodos de precios superpuestos para ${item.label}. No se realizaron cambios.`
        );
        return;
      }
    }

    setIsSaving(true);

    let savedCount = 0;

    try {
      // Guardar cada nivel utilizando los endpoints existentes.
      for (const item of preparedPrices) {
        const existingPrice = prices.find(
          (price) =>
            price.type === 1 &&
            price.crewLevel === item.level &&
            price.validFrom === period.validFrom
        );

        if (existingPrice) {
          // Actualizar el precio mensual existente.
          await updateCrewPrice(existingPrice.id, {
            amount: item.amount,
            validTo: period.validTo,
          });
        } else {
          // Crear un precio con vigencia mensual automática.
          await createCrewPrice({
            type: 1,
            crewLevel: item.level,
            amount: item.amount,
            validFrom: period.validFrom,
            validTo: period.validTo,
          });
        }

        savedCount++;
      }

      await loadPrices();

      setSuccessMessage(
        "Los precios mensuales se guardaron correctamente."
      );
    } catch (error) {
      await loadPrices();

      if (savedCount > 0) {
        setSaveError(
          `Se guardaron ${savedCount} de 3 precios. El resto no pudo guardarse: ${getErrorMessage(error)}. Los cambios anteriores se conservaron.`
        );
      } else {
        setSaveError(getErrorMessage(error));
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.contentWrapper}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>
              Actualizar cuotas
            </h1>

            <p className={styles.subtitle}>
              Administrá los precios mensuales de cada tipo de Crew.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => navigate(-1)}
            className={styles.backButton}
          >
            Volver
          </Button>
        </header>

        <section className={styles.periodCard}>
          <label className={styles.periodLabel}>
            Mes de aplicación

            <input
              className={styles.monthInput}
              type="month"
              value={selectedMonth}
              disabled={isSaving}
              onChange={(event) => {
                setSelectedMonth(event.target.value);
                setSaveError(null);
                setSuccessMessage(null);
              }}
            />
          </label>

          <div className={styles.periodInfo}>
            <span>Vigencia automática</span>

            <strong>
              {formatDisplayDate(period.validFrom)} al{" "}
              {formatDisplayDate(period.lastDay)}
            </strong>
          </div>
        </section>

        {loadError && (
          <p className={styles.errorMessage} role="alert">
            {loadError}
          </p>
        )}

        {saveError && (
          <p className={styles.errorMessage} role="alert">
            {saveError}
          </p>
        )}

        {successMessage && (
          <p className={styles.successMessage} role="status">
            {successMessage}
          </p>
        )}

        <section className={styles.tableSection}>
          <div className={styles.tableHeader}>
            <div>
              <h2>Precios por tipo de Crew</h2>

              <p>
                Configurá un único importe mensual para cada nivel.
              </p>
            </div>
          </div>

          <div className={styles.tableWrapper}>
            <Table
              data={rows}
              columns={columns}
              isLoading={isLoading}
              error={loadError}
              onRetry={() => void loadPrices()}
              getRowKey={(row) => row.level}
              emptyMessage="No hay niveles de Crew disponibles."
              minRows={3}
            />
          </div>
        </section>

        <div className={styles.footer}>
          <p className={styles.helpText}>
            Los precios se aplican desde el primer hasta el último
            día del mes seleccionado. Las fechas se calculan
            automáticamente.
          </p>

          <Button
            type="button"
            className={styles.saveButton}
            disabled={isLoading || isSaving || !!loadError}
            onClick={() => void handleSave()}
          >
            {isSaving
              ? "Guardando precios..."
              : "Guardar precios del mes"}
          </Button>
        </div>
      </div>
    </div>
  );
}
