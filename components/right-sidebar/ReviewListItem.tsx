import { Chip } from "@motif-ui/react";
import type { ReviewItem, ReviewStatus } from "../../lib/types";
import styles from "./RightSidebar.module.css";

const STATUS: Record<ReviewStatus, { label: string; variant: "warning" | "info" | "success" | "secondary" }> = {
  pending: { label: "Onay bekliyor", variant: "warning" },
  "changes-requested": { label: "Revize ediliyor", variant: "info" },
  approved: { label: "Commit bekliyor", variant: "info" },
  uncommitted: { label: "Commit'lenmedi", variant: "secondary" },
  committed: { label: "PR bekliyor", variant: "success" },
  "pr-opened": { label: "PR açıldı", variant: "success" },
};

/** Compact row (like the left sidebar's issue cards); details open in a popup. */
export default function ReviewListItem({ item, onOpen }: { item: ReviewItem; onOpen: () => void }) {
  const status = item.status ? STATUS[item.status] : null;
  return (
    <button className={styles.item} onClick={onOpen}>
      <span className={styles.meta}>
        <span className="mono muted">{item.issueKey}</span>
        {status ? <Chip label={status.label} variant={status.variant} size="xs" /> : <Chip label="örnek" variant="secondary" shape="outline" size="xs" />}
        <span className={`${styles.right} small`}>
          <span className="ok">+{item.additions}</span> <span className="bad">−{item.deletions}</span>
        </span>
      </span>
      <span className={styles.title}>{item.title}</span>
    </button>
  );
}
