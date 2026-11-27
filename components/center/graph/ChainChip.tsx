import type { ChainNode } from "../../../lib/types";
import styles from "./Graph.module.css";

/** One node in a lane's chain: a prompt, a commit, or the running indicator. */
export default function ChainChip({ node }: { node: ChainNode }) {
  switch (node.kind) {
    case "prompt":
      return (
        <span className={`${styles.chip} ${styles.chipPrompt} ${node.label ? styles.chipPromptNew : ""} mono`}>
          {node.promptId}
          {node.label && ` · "${node.label}"`}
        </span>
      );
    case "commit":
      return (
        <span className={`${styles.chip} ${styles.chipCommit} mono`}>
          {node.sha} · {node.label}
        </span>
      );
    case "running":
      return <span className={`${styles.chip} ${styles.chipRunning}`}>{node.label}</span>;
    case "planned":
      return <span className={`${styles.chip} ${styles.chipPlanned}`}>{node.label}</span>;
  }
}
