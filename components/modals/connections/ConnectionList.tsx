import { Button } from "@motif-ui/react";
import type { Connections } from "../../../lib/types";
import { FormError } from "../../shared/Field";
import StatusDot from "../../shared/StatusDot";
import { providerName } from "./providers";
import styles from "./Connections.module.css";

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

function claudeCodeStatus({ installed, loggedIn, email, orgName, plan }: Connections["claudeCode"]) {
  if (!installed) return "Claude Code bu bilgisayarda bulunamadı";
  if (!loggedIn) return "Giriş yapılmamış";
  return ["Giriş yapılmış", email, orgName, plan && `plan: ${plan}`].filter(Boolean).join(" · ");
}

/** Overview of every connection. */
export default function ConnectionList(props: Props) {
  const { connections, busy, error, onChooseAi, onDisconnectAi, onRunInTerminal, onRefresh, onConnectJira, onDisconnectJira } = props;
  const { ai, jira, github, claudeCode } = connections;
  return (
    <div className={styles.list}>
      <ConnectionRow
        icon="CC"
        iconClass={styles.iconClaude}
        name="Claude Code (terminal)"
        ok={claudeCode.loggedIn}
        status={claudeCodeStatus(claudeCode)}
      >
        {!claudeCode.installed ? (
          <Button size="sm" shape="outline" variant="secondary" label="Yenile" onClick={onRefresh} />
        ) : claudeCode.loggedIn ? (
          <Button size="sm" shape="outline" variant="secondary" label="Yenile" onClick={onRefresh} />
        ) : (
          <Button size="sm" icon="terminal" label="Terminalde giriş yap" onClick={() => onRunInTerminal("claude auth login --sso")} />
        )}
      </ConnectionRow>
      <p className={styles.rowNote}>
        {claudeCode.installed ? (
          <>
            Şirket koltuğunla (e-posta / SSO) giriş yaparsın; Claude Code&apos;u alttaki terminalde kullanırsın. Giriş
            yaptığında burası birkaç saniye içinde kendiliğinden güncellenir.
          </>
        ) : (
          <>
            Kurulum için{" "}
            <a href="https://docs.claude.com/en/docs/claude-code/setup" target="_blank" rel="noreferrer">
              Claude Code kurulum sayfasına
            </a>{" "}
            bak, sonra “Yenile”ye bas.
          </>
        )}
      </p>

      <ConnectionRow
        icon="API"
        iconClass={styles.iconAi}
        name="Claude API (opsiyonel)"
        ok={ai.connected}
        status={
          ai.connected
            ? `${providerName(ai.provider)} bağlı · ${ai.detail ?? ""}`
            : "Bağlı değil — Claude Platform (API) hesabınız yoksa gerekmez"
        }
      >
        {ai.connected ? (
          <div className="row gap-sm">
            <Button size="sm" shape="outline" variant="secondary" label="Değiştir" onClick={onChooseAi} />
            <Button size="sm" shape="outline" variant="danger" label="Bağlantıyı kes" disabled={busy} onClick={onDisconnectAi} />
          </div>
        ) : (
          <Button size="sm" shape="outline" variant="secondary" label="Bağla" onClick={onChooseAi} />
        )}
      </ConnectionRow>

      <ConnectionRow
        icon="J"
        iconClass={styles.iconJira}
        name="Jira"
        ok={jira.connected}
        status={jira.connected ? `Bağlı · ${jira.detail ?? ""}` : "Bağlı değil — özel işlerle çalışabilirsin"}
      >
        {jira.connected ? (
          <div className="row gap-sm">
            <Button size="sm" shape="outline" variant="secondary" label="Değiştir" onClick={onConnectJira} />
            <Button size="sm" shape="outline" variant="danger" label="Bağlantıyı kes" disabled={busy} onClick={onDisconnectJira} />
          </div>
        ) : (
          <Button size="sm" label="Bağla" onClick={onConnectJira} />
        )}
      </ConnectionRow>

      <ConnectionRow
        icon="GH"
        iconClass={styles.iconGithub}
        name="GitHub (gh CLI)"
        ok={github.connected}
        status={
          github.connected
            ? `Bağlı · ${github.detail ?? ""}`
            : github.installed === false
              ? "gh yüklü değil — PR açmak için gerekli"
              : "Giriş yapılmamış — PR açmak için gerekli"
        }
      >
        {github.connected ? (
          <Button size="sm" shape="outline" variant="secondary" label="Yenile" onClick={onRefresh} />
        ) : github.installed === false ? (
          <Button size="sm" icon="terminal" label="Terminalde kur" onClick={() => onRunInTerminal("brew install gh")} />
        ) : (
          <Button
            size="sm"
            icon="terminal"
            label="Terminalde giriş yap"
            onClick={() => onRunInTerminal("gh auth login --hostname github.com --web --git-protocol ssh")}
          />
        )}
      </ConnectionRow>

      {error && <FormError>{error}</FormError>}
    </div>
  );
}
