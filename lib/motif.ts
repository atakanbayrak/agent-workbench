// Small adapters for @motif-ui/react value shapes.

/** Motif inputs report `InputValue` (string | boolean | object | …); text fields only ever need the string. */
export function textValue(v: unknown): string {
  return typeof v === "string" ? v : "";
}

/** Motif Select's onChange yields the selected item ({ label, value }), not the raw value. */
export function selectValue(v: unknown): string | undefined {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && "value" in v && typeof (v as { value: unknown }).value === "string") {
    return (v as { value: string }).value;
  }
  return undefined;
}

/** selectValue narrowed to a known set of values. */
export function selectOption<T extends string>(v: unknown, allowed: readonly { value: T }[]): T | undefined {
  const raw = selectValue(v);
  return allowed.find((o) => o.value === raw)?.value;
}
