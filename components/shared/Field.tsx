import styles from "./Field.module.css";

interface FieldProps {
  label: string;
  error?: string | false | null;
  children: React.ReactNode;
}

/** Label + control + optional error message. Use inside a `.stack-lg` (or FieldRow). */
export function Field({ label, error, children }: FieldProps) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
      {error && <span className={styles.error}>{error}</span>}
    </label>
  );
}

/** Puts several Fields side by side. */
export function FieldRow({ children }: { children: React.ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}

/** Hint text under a form. */
export function FieldHint({ children }: { children: React.ReactNode }) {
  return <p className={styles.hint}>{children}</p>;
}

/** Error message not tied to a single field. */
export function FormError({ children }: { children: React.ReactNode }) {
  return <p className={styles.error}>{children}</p>;
}
