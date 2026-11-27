import styles from "./StatusDot.module.css";

/** Small green/gray dot for connected / not connected. */
export default function StatusDot({ ok }: { ok: boolean }) {
  return <span className={`${styles.dot} ${ok ? styles.ok : styles.off}`} aria-hidden="true" />;
}
