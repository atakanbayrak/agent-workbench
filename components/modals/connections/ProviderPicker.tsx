import type { AiConnection } from "./ConnectionsModal";
import { AI_PROVIDERS } from "./providers";
import styles from "./Connections.module.css";
import { useT } from "../../providers/I18nProvider";

/** ChatGPT / Gemini / Claude cards; only enabled providers can be picked. */
export default function ProviderPicker({ current, onPick }: { current: AiConnection; onPick: () => void }) {
  const t = useT();
  return (
    <div className={styles.providers}>
      {AI_PROVIDERS.map((p) => {
        const isCurrent = current.connected && current.provider === p.id;
        return (
          <button
            key={p.id}
            className={`${styles.provider} ${isCurrent ? styles.current : ""}`}
            disabled={!p.enabled}
            onClick={onPick}
          >
            <span className={`${styles.mark} ${p.id === "claude" ? styles.markClaude : ""}`}>{p.mark}</span>
            <span className={styles.providerName}>{p.name}</span>
            <span className="muted tiny">{p.vendor}</span>
            <span className={`${styles.badge} ${p.enabled ? styles.badgeOn : ""}`}>
              {isCurrent ? t("connections.providerConnected") : p.enabled ? t("connections.providerAvailable") : t("connections.providerSoon")}
            </span>
          </button>
        );
      })}
    </div>
  );
}
