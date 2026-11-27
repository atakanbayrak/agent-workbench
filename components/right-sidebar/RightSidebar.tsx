"use client";

import { useState } from "react";
import { Tab } from "@motif-ui/react";
import type { OpenedPr, ReviewItem } from "../../lib/types";
import PrCard from "./PrCard";
import ReviewListItem from "./ReviewListItem";
import styles from "./RightSidebar.module.css";

type SidebarTab = "review" | "prs";

interface Props {
  reviewItems: ReviewItem[];
  openedPrs: OpenedPr[];
  onOpenReviewItem: (item: ReviewItem) => void;
  /** When GitHub is connected: the repo picker + live PR list (replaces the sample list). */
  githubPanel?: React.ReactNode;
  prCount?: number;
}

/** "Review bekliyor" / "PR açıldı" as tabs; the selected list fills the column. */
export default function RightSidebar({ reviewItems, openedPrs, onOpenReviewItem, githubPanel, prCount }: Props) {
  const [tab, setTab] = useState<SidebarTab>("review");
  return (
    <aside className={styles.sidebar}>
      <div className={styles.tabs}>
        <Tab
          type="solid"
          position="fill"
          defaultTabId="review"
          tabs={[
            { id: "review", title: `Review bekliyor · ${reviewItems.length}` },
            { id: "prs", title: `PR açıldı · ${prCount ?? openedPrs.length}` },
          ]}
          onTabChange={(id) => setTab(id as SidebarTab)}
        />
      </div>
      {tab === "prs" && githubPanel}
      <div className={styles.list} hidden={tab === "prs" && Boolean(githubPanel)}>
        {tab === "review" &&
          (reviewItems.length ? (
            reviewItems.map((item) => <ReviewListItem key={item.issueKey} item={item} onOpen={() => onOpenReviewItem(item)} />)
          ) : (
            <p className="muted small">İncelemeye gelen iş yok.</p>
          ))}
        {tab === "prs" && !githubPanel && (
          <>
            <p className="muted small">GitHub bağlı değil — örnek PR&apos;lar. Bağlantılar&apos;dan GitHub&apos;ı bağla.</p>
            {openedPrs.map((pr) => (
              <PrCard key={pr.issueKey} pr={pr} />
            ))}
          </>
        )}
      </div>
    </aside>
  );
}
