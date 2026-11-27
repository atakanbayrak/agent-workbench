import styles from "./ContextBox.module.css";

/** A titled, read-only box for showing context (issue description, prompt, summaries). */
export default function ContextBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={styles.box}>
      <span className="eyebrow">{title}</span>
      <div className={styles.body}>{children}</div>
    </div>
  );
}
