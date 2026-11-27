import { IconButton } from "@motif-ui/react";
import type { ProjectInfo } from "../../hooks/useProject";
import type { Connections, WorkspaceInfo } from "../../lib/types";
import type { ConnectionsView } from "../modals/connections/ConnectionsModal";
import StatusChip from "./StatusChip";
import styles from "./Navbar.module.css";

interface Props {
  workspace: WorkspaceInfo;
  connections: Connections;
  onOpenConnections: (view: ConnectionsView) => void;
  onOpenSettings: () => void;
  project: ProjectInfo | null;
  projectError: string | null;
  onPickProject: () => void;
}

function BrandIcon() {
  return (
    <span className={styles.brandIcon}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" aria-hidden="true">
        <circle cx="6" cy="6" r="2.5" />
        <circle cx="18" cy="12" r="2.5" />
        <circle cx="6" cy="18" r="2.5" />
        <path d="M8.5 6h3a4 4 0 0 1 4 4M8.5 18h3a4 4 0 0 0 4-4" />
      </svg>
    </span>
  );
}

export default function Navbar(props: Props) {
  const { workspace, connections, onOpenConnections, onOpenSettings, project, projectError, onPickProject } = props;
  const { claudeCode } = connections;
  return (
    <header className={styles.navbar}>
      <div className={styles.brand}>
        <BrandIcon />
        Agent Workbench
      </div>
      <button
        className={`${styles.project} ${project ? "" : styles.projectEmpty}`}
        onClick={onPickProject}
        title={project?.path ?? projectError ?? "Workbench'in çalışacağı proje klasörünü seç"}
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          {project ? "folder_code" : "create_new_folder"}
        </span>
        {project ? project.name : projectError ? "Proje bulunamadı" : "Proje klasörü seç"}
        <span className="material-symbols-outlined" aria-hidden="true">
          arrow_drop_down
        </span>
      </button>
      {project && !project.isGitRepo && <span className={styles.warn}>git repo değil</span>}
      <div className="spacer" />
      <StatusChip ok={claudeCode.loggedIn} label="Claude" onClick={() => onOpenConnections("list")} />
      <StatusChip ok={connections.jira.connected} label="Jira" onClick={() => onOpenConnections("list")} />
      <StatusChip ok={connections.github.connected} label="GitHub" onClick={() => onOpenConnections("list")} />
      <span className={styles.settings} title="Ayarlar">
        <IconButton name="settings" size="sm" variant="secondary" onClick={onOpenSettings} />
      </span>
      <span className={styles.avatar}>{workspace.userInitials}</span>
    </header>
  );
}
