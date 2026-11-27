import StatusDot from "../shared/StatusDot";
import styles from "./Navbar.module.css";
import { useT } from "../providers/I18nProvider";

interface Props {
  ok: boolean;
  label: string;
  onClick: () => void;
}

/** "Jira bağlı" style chip; opens the connections modal. */
export default function StatusChip({ ok, label, onClick }: Props) {
  const t = useT();
  return (
    <button className={styles.chip} onClick={onClick} title={t("navbar.manageConnections")}>
      <StatusDot ok={ok} />
      {label} {ok ? t("common.connected") : t("common.notConnected")}
    </button>
  );
}
