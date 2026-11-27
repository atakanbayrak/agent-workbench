"use client";

import { useState } from "react";
import { Button, Checkbox, Chip, IconButton, InputText, Modal } from "@motif-ui/react";
import { textValue } from "../../../lib/motif";
import { FieldHint } from "../../shared/Field";
import { useDirectoryListing } from "./useDirectoryListing";
import styles from "./ProjectFolder.module.css";

interface Props {
  open: boolean;
  current: string;
  onClose: () => void;
  onSelect: (path: string) => void;
}

/** Browse the user's folders (via the local server) and pick the project repo. */
export default function ProjectFolderModal({ open, current, onClose, onSelect }: Props) {
  const dirs = useDirectoryListing(current || undefined);
  const [typed, setTyped] = useState("");
  const listing = dirs.listing;

  const display = (p: string) => (listing && p.startsWith(listing.home) ? `~${p.slice(listing.home.length)}` : p);

  return (
    <Modal
      open={open}
      title="Proje klasörünü seç"
      subtitle="Workbench bu repo'da çalışır: planlama, worktree'ler ve IDE."
      size="md"
      onClose={onClose}
      buttons={[
        <Button key="cancel" label="Vazgeç" shape="outline" variant="secondary" onClick={onClose} />,
        <Button
          key="select"
          label={listing ? `Seç: ${listing.path.split("/").pop() || "/"}` : "Seç"}
          disabled={!listing}
          onClick={() => listing && onSelect(listing.path)}
        />,
      ]}
    >
      <div className="stack">
        <div className={styles.bar}>
          <span title="Ana klasör">
            <IconButton name="home" size="sm" variant="secondary" onClick={() => dirs.go(listing?.home)} />
          </span>
          <span title="Üst klasör">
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
          {listing && listing.entries.length === 0 && <p className="muted small">Alt klasör yok.</p>}
          {listing?.truncated && <p className="muted small">İlk 500 klasör gösteriliyor.</p>}
        </div>

        <div className="row gap-sm">
          <div className="grow">
            <InputText size="sm" value={typed} onChange={(v) => setTyped(textValue(v))} placeholder="Yolu yapıştır: ~/repo/proje" />
          </div>
          <Button size="sm" shape="outline" variant="secondary" label="Git" disabled={!typed.trim()} onClick={() => dirs.go(typed.trim())} />
        </div>
        <div className="row between">
          <Checkbox size="sm" label="Gizli klasörleri göster" checked={dirs.showHidden} onChange={(v) => dirs.setShowHidden(Boolean(v))} />
          {listing && !listing.isGitRepo && <span className={styles.warn}>Bu klasör bir git repo&apos;su değil.</span>}
        </div>
        <FieldHint>Klasöre tıklayarak içine gir; doğru repo&apos;dayken “Seç”e bas.</FieldHint>
      </div>
    </Modal>
  );
}
