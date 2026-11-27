"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, IconButton } from "@motif-ui/react";
import { usePersistentState } from "../../../hooks/usePersistentState";
import { onTerminalRun } from "../../../lib/terminalBus";
import TerminalView, { type TerminalStatus } from "./TerminalView";
import styles from "./Terminal.module.css";
import { useT } from "../../providers/I18nProvider";
import type { TKey } from "../../../lib/i18n";

const MIN_HEIGHT = 120;
const STATUS_LABEL: Record<TerminalStatus, TKey> = {
  connecting: "terminal.connecting",
  connected: "terminal.connected",
  exited: "terminal.exited",
  error: "terminal.error",
};

/**
 * IntelliJ-style tool window at the bottom of the center panel:
 * a stripe with a Terminal button, and a resizable panel above it.
 */
export default function TerminalDock() {
  const t = useT();
  const [open, setOpen] = usePersistentState("aw.terminal.open", false);
  const [height, setHeight] = usePersistentState("aw.terminal.height", 280);
  // The session starts on first open and is then kept alive while the panel is hidden.
  const [session, setSession] = useState(0);
  const [status, setStatus] = useState<{ value: TerminalStatus; detail?: string }>({ value: "connecting" });
  const panelRef = useRef<HTMLDivElement>(null);

  // Start the first session when the panel opens (also when it was left open before a reload).
  useEffect(() => {
    if (open && session === 0) setSession(1);
  }, [open, session]);

  // runInTerminal(): open the panel and type the command once the shell is connected.
  // Readiness is tracked per session, so a closing old session can't clear the new one's sender.
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const sendRef = useRef<((data: string) => void) | null>(null);
  const queued = useRef<string[]>([]);
  const onReadyFor = useCallback(
    (forSession: number) => (send: ((data: string) => void) | null) => {
      if (forSession !== sessionRef.current) return;
      sendRef.current = send;
      if (send) queued.current.splice(0).forEach((c) => send(c + "\r"));
    },
    [],
  );
  useEffect(
    () =>
      onTerminalRun(({ command, fresh }) => {
        if (fresh) {
          // New shell: the old one (and anything running in it) is closed.
          if (!command && sessionRef.current === 0) return; // nothing running yet
          sendRef.current = null;
          queued.current = command ? [command] : [];
          setSession((n) => n + 1);
          if (command) setOpen(true);
          return;
        }
        setOpen(true);
        if (!command) return; // showTerminal()
        if (sendRef.current) sendRef.current(command + "\r");
        else queued.current.push(command);
      }),
    [setOpen],
  );

  const toggle = () => setOpen(!open);
  const restart = () => setSession((n) => n + 1);
  const onStatus = useCallback((value: TerminalStatus, detail?: string) => setStatus({ value, detail }), []);

  // Drag the top edge to resize; at most 75% of the center panel.
  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startHeight = panelRef.current?.offsetHeight ?? height;
    const max = (panelRef.current?.parentElement?.offsetHeight ?? 800) * 0.75;
    const move = (ev: PointerEvent) => setHeight(Math.round(Math.min(max, Math.max(MIN_HEIGHT, startHeight + startY - ev.clientY))));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <>
      {session > 0 && (
        <div ref={panelRef} className={styles.panel} style={{ height }} hidden={!open}>
          <div className={styles.resizer} onPointerDown={startResize} role="separator" aria-orientation="horizontal" aria-label={t("terminal.height")} />
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>{t("terminal.title")}</span>
            <span className={`${styles.status} ${styles[status.value]}`} title={status.detail}>
              {t(STATUS_LABEL[status.value])}
            </span>
            <div className="spacer" />
            <span title={t("terminal.newSession")}>
              <IconButton name="refresh" size="sm" variant="secondary" onClick={restart} />
            </span>
            <span title={t("terminal.hide")}>
              <IconButton name="keyboard_arrow_down" size="sm" variant="secondary" onClick={() => setOpen(false)} />
            </span>
          </div>
          <TerminalView key={session} visible={open} onStatus={onStatus} onReady={onReadyFor(session)} />
        </div>
      )}
      <div className={styles.stripe}>
        <span className={open ? styles.stripeActive : undefined}>
          <Button size="xs" shape="textonly" variant="secondary" icon="terminal" label={t("terminal.title")} onClick={toggle} />
        </span>
      </div>
    </>
  );
}
