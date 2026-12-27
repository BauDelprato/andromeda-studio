
import { useEffect, useMemo, useState } from "react";
import { LuPencil, LuPlus, LuPower, LuX } from "react-icons/lu";
import { SearchBar } from "@/components/searchbar/Searchbar";
import {
  createDiscount,
  getDiscounts,
  toggleDiscount,
  updateDiscount,
} from "@/api/discountApi";
import type { DiscountType, PaymentDiscount } from "@/features/payments/types/payment";
import { paymentCurrency } from "@/features/payments/utils/paymentFormatters";
import styles from "./Discounts.module.css";

const discountTypeLabels: Record<DiscountType, string> = {
  0: "Porcentaje",
  1: "Efectivo (importe fijo)",
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

function Discounts() {
  const [discounts, setDiscounts] = useState<PaymentDiscount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<PaymentDiscount | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<DiscountType>(0);
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [busyDiscountId, setBusyDiscountId] = useState<number | null>(null);

  async function loadDiscounts() {
    setIsLoading(true);
    setLoadError(null);

    try {
      setDiscounts(await getDiscounts());
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadDiscounts();
  }, []);

  const filteredDiscounts = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("es-AR");

    return discounts.filter((discount) => {
      const matchesName = discount.name
        .toLocaleLowerCase("es-AR")
        .includes(normalizedSearch);

      return matchesName && (showInactive || discount.isActive);
    });
  }, [discounts, search, showInactive]);

  function resetForm() {
    setName("");
    setType(0);
    setAmount("");
    setFormError(null);
    setEditingDiscount(null);
    setIsFormOpen(false);
  }

  function openCreateForm() {
    setEditingDiscount(null);
    setName("");
    setType(0);
    setAmount("");
    setFormError(null);
    setIsFormOpen(true);
    setFeedback(null);
  }

  function openEditForm(discount: PaymentDiscount) {
    setEditingDiscount(discount);
    setName(discount.name);
    setType(discount.type);
    setAmount(String(discount.discountAmount));
    setFormError(null);
    setIsFormOpen(true);
    setFeedback(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsedAmount = Number(amount.trim().replace(",", "."));

    if (!name.trim()) {
      setFormError("Ingresá un nombre para el descuento.");
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError("El valor del descuento debe ser mayor a cero.");
      return;
    }

    if (type === 0 && parsedAmount > 100) {
      setFormError("El porcentaje no puede superar el 100 %.");
      return;
    }

    setIsSaving(true);

    try {
      const payload = {
        name: name.trim(),
        type,
        discountAmount: parsedAmount,
      };

      if (editingDiscount) {
        await updateDiscount(editingDiscount.id, payload);
        setFeedback("El descuento se modificó correctamente.");
      } else {
        await createDiscount(payload);
        setFeedback("El descuento se creó correctamente.");
      }

      resetForm();
      await loadDiscounts();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggle(discount: PaymentDiscount) {
    setBusyDiscountId(discount.id);
    setFeedback(null);
    setLoadError(null);

    try {
      await toggleDiscount(discount.id);

      setFeedback(
        discount.isActive
          ? "El descuento se desactivó correctamente."
          : "El descuento se activó correctamente."
      );

      await loadDiscounts();
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setBusyDiscountId(null);
    }
  }

  function formatDiscountValue(discount: PaymentDiscount) {
    return discount.type === 0
      ? `${discount.discountAmount}%`
      : paymentCurrency.format(discount.discountAmount);
  }

  return (
    <section className={styles.screen}>
      <div className={styles.content}>
        <header className={styles.header}>
          <div>
            <h1>Gestión de Descuentos</h1>
            <p>Creá y administrá descuentos para aplicar a los pagos.</p>
          </div>

          <button
            className={styles.addButton}
            type="button"
            onClick={openCreateForm}
          >
            <LuPlus size={18} />
            Nuevo descuento
          </button>
        </header>

        {feedback && (
          <p className={styles.successMessage} role="status">
            {feedback}
          </p>
        )}

        {loadError && (
          <p className={styles.errorMessage} role="alert">
            {loadError}
          </p>
        )}

        <div className={styles.toolbar}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar descuento"
          />

          <label className={styles.inactiveFilter}>
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(event) => setShowInactive(event.target.checked)}
            />
            Mostrar inactivos
          </label>
        </div>

        <div className={styles.tableCard}>
          <div className={styles.tableTitle}>
            Descuentos registrados
          </div>

          {isLoading ? (
            <div className={styles.stateMessage}>
              Cargando descuentos...
            </div>
          ) : loadError ? (
            <div className={styles.stateMessage}>
              <button
                className={styles.secondaryButton}
                type="button"
                onClick={() => void loadDiscounts()}
              >
                Reintentar
              </button>
            </div>
          ) : filteredDiscounts.length === 0 ? (
            <div className={styles.stateMessage}>
              {search
                ? "No se encontraron descuentos con esa búsqueda."
                : "Todavía no hay descuentos registrados."}
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Tipo</th>
                    <th>Valor</th>
                    <th>Estado</th>
                    <th className={styles.actionsHeading}>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDiscounts.map((discount) => (
                    <tr key={discount.id}>
                      <td className={styles.nameCell}>
                        {discount.name}
                      </td>

                      <td>{discountTypeLabels[discount.type]}</td>

                      <td className={styles.valueCell}>
                        {formatDiscountValue(discount)}
                      </td>

                      <td>
                        <span
                          className={`${styles.status} ${
                            discount.isActive
                              ? styles.active
                              : styles.inactive
                          }`}
                        >
                          {discount.isActive ? "Activo" : "Inactivo"}
                        </span>
                      </td>

                      <td>
                        <div className={styles.rowActions}>
                          <button
                            className={styles.iconButton}
                            type="button"
                            onClick={() => openEditForm(discount)}
                            title="Editar descuento"
                            aria-label={`Editar ${discount.name}`}
                            disabled={busyDiscountId === discount.id}
                          >
                            <LuPencil size={16} />
                          </button>

                          <button
                            className={styles.iconButton}
                            type="button"
                            onClick={() => void handleToggle(discount)}
                            title={
                              discount.isActive
                                ? "Desactivar descuento"
                                : "Activar descuento"
                            }
                            aria-label={`${
                              discount.isActive
                                ? "Desactivar"
                                : "Activar"
                            } ${discount.name}`}
                            disabled={busyDiscountId === discount.id}
                          >
                            <LuPower size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {isFormOpen && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              resetForm();
            }
          }}
        >
          <section
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="discount-dialog-title"
          >
            <header className={styles.dialogHeader}>
              <h2 id="discount-dialog-title">
                {editingDiscount
                  ? "Modificar descuento"
                  : "Crear descuento"}
              </h2>

              <button
                className={styles.closeButton}
                type="button"
                onClick={resetForm}
                disabled={isSaving}
                aria-label="Cerrar"
              >
                <LuX size={19} />
              </button>
            </header>

            <form className={styles.form} onSubmit={handleSubmit}>
              <label className={styles.field}>
                <span>Nombre del descuento</span>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Ej. Descuento familiar"
                  maxLength={100}
                  required
                  autoFocus
                />
              </label>

              <label className={styles.field}>
                <span>Tipo de descuento</span>
                <select
                  value={type}
                  onChange={(event) =>
                    setType(Number(event.target.value) as DiscountType)
                  }
                >
                  <option value={0}>Porcentaje (%)</option>
                  <option value={1}>Efectivo (importe fijo en $)</option>
                </select>
              </label>

              <label className={styles.field}>
                <span>
                  {type === 0
                    ? "Porcentaje de descuento"
                    : "Importe a descontar"}
                </span>

                <div className={styles.amountInput}>
                  {type === 1 && <span>$</span>}

                  <input
                    type="number"
                    min="0.01"
                    max={type === 0 ? "100" : undefined}
                    step="0.01"
                    inputMode="decimal"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder={type === 0 ? "Ej. 15" : "Ej. 5000"}
                    required
                  />

                  {type === 0 && <span>%</span>}
                </div>

                <small>
                  {type === 0
                    ? "Se calcula sobre el subtotal de los cargos seleccionados."
                    : "Se resta este importe fijo del subtotal."}
                </small>
              </label>

              {formError && (
                <p className={styles.formError} role="alert">
                  {formError}
                </p>
              )}

              <div className={styles.dialogActions}>
                <button
                  className={styles.secondaryButton}
                  type="button"
                  onClick={resetForm}
                  disabled={isSaving}
                >
                  Cancelar
                </button>

                <button
                  className={styles.primaryButton}
                  type="submit"
                  disabled={isSaving}
                >
                  {isSaving
                    ? "Guardando..."
                    : editingDiscount
                      ? "Guardar cambios"
                      : "Crear descuento"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

export default Discounts;
