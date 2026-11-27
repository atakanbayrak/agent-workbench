"use client";

import { Checkbox, Chip, IconButton, Select } from "@motif-ui/react";
import { selectValue } from "../../lib/motif";
import type { GithubPr } from "../../lib/types";
import styles from "./RightSidebar.module.css";

interface Props {
  repos: { fullName: string; private: boolean }[] | null;
  reposError: string | null;
  repo: string;
  onRepoChange: (repo: string) => void;
  mine: boolean;
  onMineChange: (mine: boolean) => void;
  prs: GithubPr[] | null;
  prsError: string | null;
  loading: boolean;
  onRefresh: () => void;
  /** PR urls opened from the app (marked on the cards). */
  workbenchPrUrls: Set<string>;
}

const REVIEW: Record<string, { label: string; variant: "success" | "danger" | "warning" }> = {
  APPROVED: { label: "Onaylandı", variant: "success" },
  CHANGES_REQUESTED: { label: "Değişiklik istendi", variant: "danger" },
  REVIEW_REQUIRED: { label: "Review bekliyor", variant: "warning" },
};

function ago(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 60) return `${Math.max(min, 1)} dk önce`;
  if (min < 60 * 24) return `${Math.round(min / 60)} sa önce`;
  return `${Math.round(min / 60 / 24)} gün önce`;
}

/** "PR açıldı" tab when GitHub is connected: repo picker + the repo's open PRs. */
export default function GithubPrPanel(props: Props) {
  const { repos, repo, prs } = props;
  const options = (repos ?? []).map((r) => ({ label: r.fullName, value: r.fullName }));
  if (repo && !options.some((o) => o.value === repo)) options.unshift({ label: repo, value: repo });

  return (
    <>
      <div className={styles.prControls}>
        <div className="row gap-sm">
          <div className="grow">
            <Select
              // Motif's Select doesn't pick up a value whose option arrives later — remount when options load.
              key={`${repo}:${options.length}`}
              size="sm"
              filterable
              loading={!repos && !props.reposError}
              placeholder="Repo seç"
              data={options}
              value={repo}
              onChange={(v) => {
                const r = selectValue(v);
                if (r) props.onRepoChange(r);
              }}
            />
          </div>
          <span title="Yenile">
            <IconButton name="refresh" size="sm" variant="secondary" disabled={props.loading || !repo} onClick={props.onRefresh} />
          </span>
        </div>
        <Checkbox size="sm" label="Sadece benim açtıklarım" checked={props.mine} onChange={(v) => props.onMineChange(Boolean(v))} />
        {props.reposError && <p className="bad small">{props.reposError}</p>}
      </div>

      <div className={styles.list}>
        {props.prsError && <p className="bad small">{props.prsError}</p>}
        {!repo && <p className="muted small">Açık PR&apos;larını görmek istediğin repo&apos;yu seç.</p>}
        {repo && !prs && !props.prsError && <p className="muted small">Yükleniyor…</p>}
        {prs && prs.length === 0 && <p className="muted small">Açık PR yok.</p>}
        {prs?.map((pr) => {
          const review = pr.reviewDecision ? REVIEW[pr.reviewDecision] : undefined;
          return (
            <a key={pr.number} className={styles.item} href={pr.url} target="_blank" rel="noreferrer" title="GitHub'da aç">
              <span className={styles.meta}>
                <span className="mono accent">#{pr.number}</span>
                {pr.isDraft && <Chip label="Draft" variant="secondary" shape="outline" size="xs" />}
                {review && <Chip label={review.label} variant={review.variant} size="xs" />}
                {props.workbenchPrUrls.has(pr.url) && <Chip label="Workbench" variant="info" size="xs" />}
                <span className={`${styles.right} muted`}>{ago(pr.updatedAt)}</span>
              </span>
              <span className={styles.title}>{pr.title}</span>
              <span className="mono tiny muted">
                {pr.author} · {pr.base} ← {pr.head}
              </span>
            </a>
          );
        })}
      </div>
    </>
  );
}
