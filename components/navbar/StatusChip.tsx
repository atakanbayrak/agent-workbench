import StatusDot from "../shared/StatusDot";
import styles from "./Navbar.module.css";

interface Props {
  ok: boolean;
  label: string;
  onClick: () => void;
}

/** "Jira bağlı" style chip; opens the connections modal. */
export default function StatusChip({ ok, label, onClick }: Props) {
  return (
    <button className={styles.chip} onClick={onClick} title="Bağlantıları yönet">
      <StatusDot ok={ok} />
      {label} {ok ? "bağlı" : "bağlı değil"}
    </button>
  );
}
