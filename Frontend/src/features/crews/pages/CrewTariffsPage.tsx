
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
  createRegistrationPrice,
  getPrices,
  updateCrewPrice,
  updateRegistrationPrice,
  type Price,
} from "@/api/priceApi";

import styles from "./CrewTariffsPage.module.css";

interface CrewPriceRow {
  level: CrewLevel;
  label: string;
  currentPrice: Price | null;
}

interface RegistrationPriceRow {
  label: string;
  currentPrice: Price | null;
}

type PricesByLevel = Record<CrewLevel, string>;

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

function getMonthBounds(monthValue: string) {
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

function getYearBounds(year: number) {
  if (!Number.isInteger(year) || year < 1 || year > 9998) {
    throw new Error("El año seleccionado no es válido.");
  }

  return {
    validFrom: `${year}-01-01`,
    validTo: `${year + 1}-01-01`,
    lastDay: `${year}-12-31`,
  };
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado.";
}

function findCrewPrice(
  prices: Price[],
  level: CrewLevel,
  periodStart: string
): Price | null {
  return (
    prices
      .filter(
        (price) =>
          price.type === 1 &&
          price.crewLevel === level &&
          price.validFrom <= periodStart &&
          (!price.validTo || periodStart < price.validTo)
      )
      .sort((a, b) => b.validFrom.localeCompare(a.validFrom))[0] ?? null
  );
}

function findRegistrationPrice(
  prices: Price[],
  yearStart: string
): Price | null {
  return (
    prices
      .filter(
        (price) =>
          price.type === 0 &&
          price.crewLevel === null &&
          price.validFrom <= yearStart &&
          (!price.validTo || yearStart < price.validTo)
      )
      .sort((a, b) => b.validFrom.localeCompare(a.validFrom))[0] ?? null
  );
}

export default function CrewTariffsPage() {
  const navigate = useNavigate();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [registrationYear, setRegistrationYear] = useState(
    new Date().getFullYear()
  );

  const [prices, setPrices] = useState<Price[]>([]);

  const [amounts, setAmounts] = useState<PricesByLevel>({
    0: "",
    1: "",
    2: "",
  });

  const [registrationAmount, setRegistrationAmount] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingRegistration, setIsSavingRegistration] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const period = useMemo(
    () => getMonthBounds(selectedMonth),
    [selectedMonth]
  );

  const registrationPeriod = useMemo(
    () => getYearBounds(registrationYear),
    [registrationYear]
  );

  const loadPrices = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const response = await getPrices();

      // Conservamos Registration y Crew.
      setPrices(response);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPrices();
  }, [loadPrices]);

  const crewRows: CrewPriceRow[] = useMemo(
    () =>
      LEVEL_OPTIONS.map((option) => ({
        level: option.value,
        label: option.label,
        currentPrice: findCrewPrice(
          prices,
          option.value,
          period.validFrom
        ),
      })),
    [prices, period.validFrom]
  );

  const registrationPrice = useMemo(
    () => findRegistrationPrice(prices, registrationPeriod.validFrom),
    [prices, registrationPeriod.validFrom]
  );

  useEffect(() => {
    const nextAmounts = {} as PricesByLevel;

    crewRows.forEach((row) => {
      nextAmounts[row.level] = row.currentPrice
        ? String(row.currentPrice.amount)
        : "";
    });

    setAmounts(nextAmounts);
  }, [crewRows]);

  useEffect(() => {
    setRegistrationAmount(
      registrationPrice ? String(registrationPrice.amount) : ""
    );
  }, [registrationPrice]);

  function updateAmount(level: CrewLevel, value: string) {
    setAmounts((current) => ({
      ...current,
      [level]: value,
    }));

    setSaveError(null);
    setSuccessMessage(null);
  }

  const crewColumns: TableColumn<CrewPriceRow>[] = [
    {
      header: "Tipo de Crew",
      render: (row) => <strong>{row.label}</strong>,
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

  const registrationColumns: TableColumn<RegistrationPriceRow>[] = [
    {
      header: "Concepto",
      render: (row) => <strong>{row.label}</strong>,
    },
    {
      header: "Precio de inscripción",
      render: () => (
        <CurrencyInput
          label="Importe de inscripción"
          value={registrationAmount}
          disabled={isSavingRegistration}
          onChange={(value) => {
            setRegistrationAmount(value);
            setSaveError(null);
            setSuccessMessage(null);
          }}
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

  async function handleSaveCrewPrices() {
    setSaveError(null);
    setSuccessMessage(null);

    const preparedPrices = [];

    for (const option of LEVEL_OPTIONS) {
      const rawAmount = amounts[option.value].trim();
      const amount = Number(rawAmount.replace(",", "."));

      if (
        rawAmount === "" ||
        !Number.isFinite(amount) ||
        amount < 0 ||
        Math.round(amount * 100) !== amount * 100
      ) {
        setSaveError(
          `Ingresá un importe válido para ${option.label}.`
        );
        return;
      }

      preparedPrices.push({
        level: option.value,
        label: option.label,
        amount,
      });
    }

    for (const item of preparedPrices) {
      const existingForLevel = prices.filter(
        (price) =>
          price.type === 1 &&
          price.crewLevel === item.level
      );

      const conflictingPrice = existingForLevel.find(
        (price) =>
          price.validFrom > period.validFrom &&
          price.validFrom < period.validTo
      );

      if (conflictingPrice) {
        setSaveError(
          `Existe otro precio que comienza dentro del mes seleccionado para ${item.label}. No se realizaron cambios.`
        );
        return;
      }
    }

    setIsSaving(true);

    let savedCount = 0;

    try {
      for (const item of preparedPrices) {
        const existingPrice = prices.find(
          (price) =>
            price.type === 1 &&
            price.crewLevel === item.level &&
            price.validFrom === period.validFrom
        );

        if (existingPrice) {
          await updateCrewPrice(existingPrice.id, {
            amount: item.amount,
            validTo: period.validTo,
          });
        } else {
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
        "Los precios mensuales de Crew se guardaron correctamente."
      );
    } catch (error) {
      await loadPrices();

      setSaveError(
        savedCount > 0
          ? `Se guardaron ${savedCount} de 3 precios. ${getErrorMessage(error)}`
          : getErrorMessage(error)
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveRegistration() {
    setSaveError(null);
    setSuccessMessage(null);

    const rawAmount = registrationAmount.trim();
    const amount = Number(rawAmount.replace(",", "."));

    if (
      rawAmount === "" ||
      !Number.isFinite(amount) ||
      amount < 0 ||
      Math.round(amount * 100) !== amount * 100
    ) {
      setSaveError(
        "Ingresá un importe válido para la inscripción."
      );
      return;
    }

    const yearStart = registrationPeriod.validFrom;
    const yearEnd = registrationPeriod.validTo;

    const futurePriceInsideYear = prices.find(
      (price) =>
        price.type === 0 &&
        price.crewLevel === null &&
        price.validFrom > yearStart &&
        price.validFrom < yearEnd
    );

    if (futurePriceInsideYear) {
      setSaveError(
        "Ya existe otro precio de inscripción que comienza dentro de este año. No se realizaron cambios."
      );
      return;
    }

    // Si el precio comenzó en otro período, no lo modificamos:
    // podría afectar años anteriores.
    if (
      registrationPrice &&
      registrationPrice.validFrom !== yearStart
    ) {
      setSaveError(
        `El precio vigente para ${registrationYear} comenzó el ${formatDisplayDate(registrationPrice.validFrom)}. Para no modificar otros períodos, no actualizamos ese registro automáticamente.`
      );
      return;
    }

    setIsSavingRegistration(true);

    try {
      if (registrationPrice) {
        await updateRegistrationPrice(registrationPrice.id, {
          amount,
          validTo: yearEnd,
        });
      } else {
        await createRegistrationPrice({
          type: 0,
          crewLevel: null,
          amount,
          validFrom: yearStart,
          validTo: yearEnd,
        });
      }

      await loadPrices();

      setSuccessMessage(
        `El precio de inscripción para ${registrationYear} se guardó correctamente.`
      );
    } catch (error) {
      setSaveError(getErrorMessage(error));
      await loadPrices();
    } finally {
      setIsSavingRegistration(false);
    }
  }

  const registrationRows: RegistrationPriceRow[] = [
    {
      label: "Inscripción anual",
      currentPrice: registrationPrice,
    },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.contentWrapper}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>Actualizar cuotas</h1>
            <p className={styles.subtitle}>
              Administrá los precios mensuales de Crew y los precios
              de inscripción.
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

        {/* PRECIOS MENSUALES DE CREW */}
        <section className={styles.tableSection}>
          <div className={styles.periodCard}>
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
          </div>

          <div className={styles.tableHeader}>
            <div>
              <h2>Precios por tipo de Crew</h2>
              <p>
                Un único importe mensual para cada nivel.
              </p>
            </div>
          </div>

          <Table
            data={crewRows}
            columns={crewColumns}
            isLoading={isLoading}
            error={loadError}
            onRetry={() => void loadPrices()}
            getRowKey={(row) => row.level}
            emptyMessage="No hay niveles de Crew disponibles."
            minRows={3}
          />

          <div className={styles.footer}>
            <p className={styles.helpText}>
              Los precios se aplican desde el primer hasta el último
              día del mes seleccionado.
            </p>

            <Button
              type="button"
              className={styles.saveButton}
              disabled={isLoading || isSaving || !!loadError}
              onClick={() => void handleSaveCrewPrices()}
            >
              {isSaving
                ? "Guardando..."
                : "Guardar precios de Crew"}
            </Button>
          </div>
        </section>

        {/* PRECIO DE INSCRIPCIÓN */}
        <section className={styles.registrationSection}>
          <div className={styles.registrationHeader}>
            <div>
              <h2>Precio de inscripción</h2>
              <p>
                Configurá el importe anual de inscripción.
              </p>
            </div>

            <label className={styles.periodLabel}>
              Año de aplicación
              <input
                className={styles.yearInput}
                type="number"
                min={2000}
                max={9998}
                step={1}
                value={registrationYear}
                disabled={isSavingRegistration}
                onChange={(event) => {
                  setRegistrationYear(Number(event.target.value));
                  setSaveError(null);
                  setSuccessMessage(null);
                }}
              />
            </label>
          </div>

          <div className={styles.registrationPeriod}>
            Vigencia automática:{" "}
            <strong>
              {formatDisplayDate(registrationPeriod.validFrom)} al{" "}
              {formatDisplayDate(registrationPeriod.lastDay)}
            </strong>
          </div>

          <Table
            data={registrationRows}
            columns={registrationColumns}
            isLoading={isLoading}
            error={loadError}
            onRetry={() => void loadPrices()}
            getRowKey={(row) => row.label}
            emptyMessage="No hay precio de inscripción."
            minRows={1}
          />

          <div className={styles.footer}>
            <p className={styles.helpText}>
              El precio se utiliza para los cargos de inscripción
              del año seleccionado.
            </p>

            <Button
              type="button"
              className={styles.saveButton}
              disabled={
                isLoading ||
                isSavingRegistration ||
                !!loadError ||
                !Number.isInteger(registrationYear) ||
                registrationYear < 2000 ||
                registrationYear > 9998
              }
              onClick={() => void handleSaveRegistration()}
            >
              {isSavingRegistration
                ? "Guardando..."
                : "Guardar inscripción"}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
