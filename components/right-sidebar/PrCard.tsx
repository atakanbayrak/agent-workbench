import { Link } from "@motif-ui/react";
import type { OpenedPr } from "../../lib/types";
import styles from "./RightSidebar.module.css";

export default function PrCard({ pr }: { pr: OpenedPr }) {
  return (
    <div className={styles.item}>
      <span className={styles.meta}>
        <span className="mono muted">{pr.issueKey}</span>
        <span className={`${styles.right} small`}>
          <Link url={pr.url} label={`PR #${pr.number}`} />
        </span>
      </span>
      <span className={styles.title}>{pr.title}</span>
      <span className="muted tiny">{pr.state}</span>
    </div>
  );
}
