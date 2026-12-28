
export const AGE_OPTIONS = [
  { value: 0, label: "Baby" },
  { value: 1, label: "Infantil A" },
  { value: 2, label: "Infantil B" },
  { value: 8, label: "Junior" },
  { value: 3, label: "Juvenil A" },
  { value: 6, label: "Juvenil B" },
  { value: 4, label: "Juvenil Adulto" },
  { value: 9, label: "Varsity" },
  { value: 7, label: "Adulto" },
  { value: 5, label: "Senior" },
] as const satisfies ReadonlyArray<{ value: number; label: string }>;
