import type { AiConnection } from "./ConnectionsModal";
import { AI_PROVIDERS } from "./providers";
import styles from "./Connections.module.css";

/** ChatGPT / Gemini / Claude cards; only enabled providers can be picked. */
export default function ProviderPicker({ current, onPick }: { current: AiConnection; onPick: () => void }) {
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
              {isCurrent ? "Bağlı" : p.enabled ? "Kullanılabilir" : "Yakında"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
