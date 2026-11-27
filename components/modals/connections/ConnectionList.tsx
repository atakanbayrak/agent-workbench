import { Button } from "@motif-ui/react";
import type { Connections } from "../../../lib/types";
import { FormError } from "../../shared/Field";
import StatusDot from "../../shared/StatusDot";
import { providerName } from "./providers";
import styles from "./Connections.module.css";
import { useT } from "../../providers/I18nProvider";
import type { TFunction } from "../../../lib/i18n";

interface RowProps {
  icon: string;
  iconClass: string;
  name: string;
  ok: boolean;
  status: string;
  children: React.ReactNode; // actions
}

function ConnectionRow({ icon, iconClass, name, ok, status, children }: RowProps) {
  return (
    <div className={styles.row}>
      <div className={`${styles.icon} ${iconClass}`}>{icon}</div>
      <div className={styles.main}>
        <span className={styles.name}>{name}</span>
        <span className="muted small">
          <StatusDot ok={ok} /> {status}
        </span>
      </div>
      {children}
    </div>
  );
}

interface Props {
  connections: Connections;
  busy: boolean;
  error: string | null;
  onChooseAi: () => void;
  onDisconnectAi: () => void;
  onRunInTerminal: (command: string) => void;
  onRefresh: () => void;
  onConnectJira: () => void;
  onDisconnectJira: () => void;
}

function claudeCodeStatus({ installed, loggedIn, email, orgName, plan }: Connections["claudeCode"], t: TFunction) {
  if (!installed) return t("connections.ccMissing");
  if (!loggedIn) return t("connections.loggedOut");
  return [t("connections.loggedIn"), email, orgName, plan && `plan: ${plan}`].filter(Boolean).join(" · ");
}

/** Overview of every connection. */
export default function ConnectionList(props: Props) {
  const t = useT();
  const { connections, busy, error, onChooseAi, onDisconnectAi, onRunInTerminal, onRefresh, onConnectJira, onDisconnectJira } = props;
  const { ai, jira, github, claudeCode } = connections;
  return (
    <div className={styles.list}>
      <ConnectionRow
        icon="CC"
        iconClass={styles.iconClaude}
        name={t("connections.ccName")}
        ok={claudeCode.loggedIn}
        status={claudeCodeStatus(claudeCode, t)}
      >
        {!claudeCode.installed ? (
          <Button size="sm" shape="outline" variant="secondary" label={t("common.refresh")} onClick={onRefresh} />
        ) : claudeCode.loggedIn ? (
          <Button size="sm" shape="outline" variant="secondary" label={t("common.refresh")} onClick={onRefresh} />
        ) : (
          <Button size="sm" icon="terminal" label={t("common.loginInTerminal")} onClick={() => onRunInTerminal("claude auth login --sso")} />
        )}
      </ConnectionRow>
      <p className={styles.rowNote}>
        {claudeCode.installed ? (
          t("connections.ccNote")
        ) : (
          <>
            {t("connections.ccInstallPrefix")}{" "}
            <a href="https://docs.claude.com/en/docs/claude-code/setup" target="_blank" rel="noreferrer">
              {t("connections.ccInstallLink")}
            </a>{" "}
            {t("connections.ccInstallSuffix")}
          </>
        )}
      </p>

      <ConnectionRow
        icon="API"
        iconClass={styles.iconAi}
        name={t("connections.apiName")}
        ok={ai.connected}
        status={
          ai.connected
            ? t("connections.apiConnected", { provider: providerName(ai.provider), detail: ai.detail ?? "" })
            : t("connections.apiNotConnected")
        }
      >
        {ai.connected ? (
          <div className="row gap-sm">
            <Button size="sm" shape="outline" variant="secondary" label={t("common.change")} onClick={onChooseAi} />
            <Button size="sm" shape="outline" variant="danger" label={t("common.disconnect")} disabled={busy} onClick={onDisconnectAi} />
          </div>
        ) : (
          <Button size="sm" shape="outline" variant="secondary" label={t("common.connect")} onClick={onChooseAi} />
        )}
      </ConnectionRow>

      <ConnectionRow
        icon="J"
        iconClass={styles.iconJira}
        name="Jira"
        ok={jira.connected}
        status={jira.connected ? t("connections.jiraConnected", { detail: jira.detail ?? "" }) : t("connections.jiraNotConnected")}
      >
        {jira.connected ? (
          <div className="row gap-sm">
            <Button size="sm" shape="outline" variant="secondary" label={t("common.change")} onClick={onConnectJira} />
            <Button size="sm" shape="outline" variant="danger" label={t("common.disconnect")} disabled={busy} onClick={onDisconnectJira} />
          </div>
        ) : (
          <Button size="sm" label={t("common.connect")} onClick={onConnectJira} />
        )}
      </ConnectionRow>

      <ConnectionRow
        icon="GH"
        iconClass={styles.iconGithub}
        name={t("connections.githubName")}
        ok={github.connected}
        status={
          github.connected
            ? t("connections.jiraConnected", { detail: github.detail ?? "" })
            : github.installed === false
              ? t("connections.githubMissing")
              : t("connections.githubLoggedOut")
        }
      >
        {github.connected ? (
          <Button size="sm" shape="outline" variant="secondary" label={t("common.refresh")} onClick={onRefresh} />
        ) : github.installed === false ? (
          <Button size="sm" icon="terminal" label={t("common.installInTerminal")} onClick={() => onRunInTerminal("brew install gh")} />
        ) : (
          <Button
            size="sm"
            icon="terminal"
            label={t("common.loginInTerminal")}
            onClick={() => onRunInTerminal("gh auth login --hostname github.com --web --git-protocol ssh")}
          />
        )}
      </ConnectionRow>

      {error && <FormError>{error}</FormError>}
    </div>
  );
}
