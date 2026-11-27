"use client";

import { useState } from "react";
import { Button, Modal } from "@motif-ui/react";
import type { Connections } from "../../../lib/types";
import ClaudeKeyForm from "./ClaudeKeyForm";
import ConnectionList from "./ConnectionList";
import ProviderPicker from "./ProviderPicker";
import JiraForm, { type JiraFormValue } from "./JiraForm";
import { useConnectionApi } from "./useConnectionApi";
import { useT } from "../../providers/I18nProvider";
import type { TKey } from "../../../lib/i18n";

export type ConnectionsView = "list" | "ai-providers" | "claude" | "jira";
export type AiConnection = Connections["ai"];

interface Props {
  open: boolean;
  initialView?: ConnectionsView;
  connections: Connections;
  onClose: () => void;
  onChange: (c: Connections) => void;
  /** Runs a command in the embedded terminal (the modal closes). */
  onRunInTerminal: (command: string) => void;
  onRefresh: () => void;
}

const COPY: Record<ConnectionsView, { title: TKey; subtitle: TKey }> = {
  list: { title: "connections.title", subtitle: "connections.subtitle" },
  "ai-providers": { title: "connections.aiTitle", subtitle: "connections.aiSubtitle" },
  claude: { title: "connections.claudeTitle", subtitle: "connections.claudeSubtitle" },
  jira: { title: "connections.jiraTitle", subtitle: "connections.jiraSubtitle" },
};

/** Connections overview → AI provider picker → Claude key form. Render with a fresh `key` per opening. */
export default function ConnectionsModal(props: Props) {
  const { open, initialView = "list", connections, onClose, onChange, onRunInTerminal, onRefresh } = props;
  const t = useT();
  const [view, setViewState] = useState<ConnectionsView>(initialView);
  const [apiKey, setApiKey] = useState("");
  const [jiraForm, setJiraForm] = useState<JiraFormValue>({ baseUrl: "", email: "", token: "" });
  const claude = useConnectionApi("claude", onChange);
  const jira = useConnectionApi("jira", onChange);

  const setView = (v: ConnectionsView) => {
    claude.clearError(); // errors belong to the screen they happened on
    jira.clearError();
    setViewState(v);
  };

  const connect = async () => {
    if (await claude.connect({ apiKey })) {
      setApiKey("");
      setView("list");
    }
  };

  const connectJira = async () => {
    if (await jira.connect(jiraForm)) {
      setJiraForm({ baseUrl: "", email: "", token: "" });
      setView("list");
    }
  };

  const back = (to: ConnectionsView) => (
    <Button key="back" label={t("common.back")} shape="outline" variant="secondary" onClick={() => setView(to)} />
  );
  const footer =
    view === "jira"
      ? [
          back("list"),
          <Button
            key="connect"
            label={jira.busy ? t("connections.verifying") : t("connections.verifyConnect")}
            disabled={jira.busy || !jiraForm.baseUrl.trim() || !jiraForm.email.trim() || !jiraForm.token.trim()}
            onClick={connectJira}
          />,
        ]
      : view === "claude"
      ? [
          back("ai-providers"),
          <Button
            key="connect"
            label={claude.busy ? t("connections.verifying") : t("connections.verifyConnect")}
            disabled={claude.busy || !apiKey.trim()}
            onClick={connect}
          />,
        ]
      : view === "ai-providers"
        ? [back("list")]
        : [<Button key="close" label={t("common.close")} onClick={onClose} />];

  return (
    <Modal open={open} title={t(COPY[view].title)} subtitle={t(COPY[view].subtitle)} size="md" onClose={onClose} buttons={footer}>
      {view === "list" && (
        <ConnectionList
          connections={connections}
          busy={claude.busy || jira.busy}
          error={claude.error ?? jira.error}
          onChooseAi={() => setView("ai-providers")}
          onDisconnectAi={claude.disconnect}
          onConnectJira={() => setView("jira")}
          onDisconnectJira={jira.disconnect}
          onRunInTerminal={onRunInTerminal}
          onRefresh={onRefresh}
        />
      )}
      {view === "ai-providers" && <ProviderPicker current={connections.ai} onPick={() => setView("claude")} />}
      {view === "claude" && <ClaudeKeyForm apiKey={apiKey} onApiKeyChange={setApiKey} error={claude.error} />}
      {view === "jira" && <JiraForm value={jiraForm} onChange={setJiraForm} error={jira.error} />}
    </Modal>
  );
}
