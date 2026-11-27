"use client";

import { useState } from "react";
import { Button, Checkbox, Chip, IconButton, InputText, Modal } from "@motif-ui/react";
import { textValue } from "../../../lib/motif";
import { FieldHint } from "../../shared/Field";
import { useDirectoryListing } from "./useDirectoryListing";
import styles from "./ProjectFolder.module.css";
import { useT } from "../../providers/I18nProvider";

interface Props {
  open: boolean;
  current: string;
  onClose: () => void;
  onSelect: (path: string) => void;
}

/** Browse the user's folders (via the local server) and pick the project repo. */
export default function ProjectFolderModal({ open, current, onClose, onSelect }: Props) {
  const t = useT();
  const dirs = useDirectoryListing(current || undefined);
  const [typed, setTyped] = useState("");
  const listing = dirs.listing;

  const display = (p: string) => (listing && p.startsWith(listing.home) ? `~${p.slice(listing.home.length)}` : p);

  return (
    <Modal
      open={open}
      title={t("folder.title")}
      subtitle={t("folder.subtitle")}
      size="md"
      onClose={onClose}
      buttons={[
        <Button key="cancel" label={t("common.cancel")} shape="outline" variant="secondary" onClick={onClose} />,
        <Button
          key="select"
          label={listing ? t("folder.selectName", { name: listing.path.split("/").pop() || "/" }) : t("common.select")}
          disabled={!listing}
          onClick={() => listing && onSelect(listing.path)}
        />,
      ]}
    >
      <div className="stack">
        <div className={styles.bar}>
          <span title={t("folder.home")}>
            <IconButton name="home" size="sm" variant="secondary" onClick={() => dirs.go(listing?.home)} />
          </span>
          <span title={t("folder.up")}>
            <IconButton name="arrow_back" size="sm" variant="secondary" disabled={!listing?.parent} onClick={() => listing?.parent && dirs.go(listing.parent)} />
          </span>
          <span className={`mono ${styles.path}`} title={listing?.path}>
            {listing ? display(listing.path) : "…"}
          </span>
          {listing?.isGitRepo && <Chip label="git" variant="success" size="xs" />}
        </div>

        <div className={styles.list} aria-busy={dirs.loading}>
          {dirs.error && <p className={styles.error}>{dirs.error}</p>}
          {listing?.entries.map((e) => (
            <button key={e.path} className={styles.row} onClick={() => dirs.go(e.path)} title={e.path}>
              <span className={`material-symbols-outlined ${styles.icon}`} aria-hidden="true">
                {e.isGitRepo ? "folder_code" : "folder"}
              </span>
              <span className={styles.name}>{e.name}</span>
              {e.isGitRepo && <Chip label="git" variant="success" size="xs" />}
            </button>
          ))}
          {listing && listing.entries.length === 0 && <p className="muted small">{t("folder.empty")}</p>}
          {listing?.truncated && <p className="muted small">{t("folder.truncated")}</p>}
        </div>

        <div className="row gap-sm">
          <div className="grow">
            <InputText size="sm" value={typed} onChange={(v) => setTyped(textValue(v))} placeholder={t("folder.pastePath")} />
          </div>
          <Button size="sm" shape="outline" variant="secondary" label={t("folder.go")} disabled={!typed.trim()} onClick={() => dirs.go(typed.trim())} />
        </div>
        <div className="row between">
          <Checkbox size="sm" label={t("folder.showHidden")} checked={dirs.showHidden} onChange={(v) => dirs.setShowHidden(Boolean(v))} />
          {listing && !listing.isGitRepo && <span className={styles.warn}>{t("folder.notGit")}</span>}
        </div>
        <FieldHint>{t("folder.hint")}</FieldHint>
      </div>
    </Modal>
  );
}
