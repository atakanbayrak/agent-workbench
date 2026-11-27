"use client";

import { useEffect, useRef } from "react";
import "@xterm/xterm/css/xterm.css";
import styles from "./Terminal.module.css";
import { t } from "../../../lib/i18n";

export type TerminalStatus = "connecting" | "connected" | "exited" | "error";

interface Props {
  /** Fit + resize the terminal when this changes (e.g. the panel becomes visible). */
  visible: boolean;
  onStatus: (status: TerminalStatus, detail?: string) => void;
  /** Called with a function that types into the shell once the session is connected (null when gone). */
  onReady?: (send: ((data: string) => void) | null) => void;
}

// IntelliJ New UI dark terminal colors.
const THEME = {
  background: "#1e1f22",
  foreground: "#dfe1e5",
  cursor: "#dfe1e5",
  selectionBackground: "#214283",
  black: "#1e1f22",
  red: "#f75464",
  green: "#5fb865",
  yellow: "#e5a23b",
  blue: "#548af7",
  magenta: "#c7b8ff",
  cyan: "#2fb4c8",
  white: "#dfe1e5",
  brightBlack: "#6f737a",
};

/**
 * One shell session: xterm.js in the browser, node-pty on the server (lib/server/terminal.ts).
 * Mount it once and keep it mounted while hidden, so the session survives closing the panel.
 * Remount (new `key`) to start a fresh session.
 */
export default function TerminalView({ visible, onStatus, onReady }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<(() => void) | null>(null);
  const statusRef = useRef(onStatus);
  statusRef.current = onStatus;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      // xterm touches `window`, so load it only in the browser.
      const [{ Terminal }, { FitAddon }] = await Promise.all([import("@xterm/xterm"), import("@xterm/addon-fit")]);
      await document.fonts.ready;
      if (disposed || !hostRef.current) return;

      const fontFamily =
        getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim() || "ui-monospace, monospace";
      const term = new Terminal({ fontFamily, fontSize: 12, lineHeight: 1.2, cursorBlink: true, theme: THEME, scrollback: 5000 });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(hostRef.current);
      fit.fit();

      statusRef.current("connecting");
      const res = await fetch("/api/terminal", { method: "POST" }).catch(() => null);
      const data = res ? ((await res.json().catch(() => ({}))) as { url?: string; error?: string }) : {};
      if (disposed) return term.dispose();
      if (!res?.ok || !data.url) {
        statusRef.current("error", data.error ?? t("terminal.unreachable"));
        term.writeln(`\x1b[31m${data.error ?? t("terminal.unreachable")}\x1b[0m`);
        cleanup = () => term.dispose();
        return;
      }

      const ws = new WebSocket(`${data.url}&cols=${term.cols}&rows=${term.rows}`);
      const send = (msg: object) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(msg));
      // Commands typed before the shell has drawn its prompt are dropped by zsh's startup,
      // so report "ready" only once the first output has arrived and gone quiet.
      let readyTimer: number | undefined;
      let announced = false;
      const announceReady = () => {
        if (announced || disposed) return;
        announced = true;
        readyRef.current?.((d) => send({ type: "input", data: d }));
      };
      const fallbackTimer = window.setTimeout(announceReady, 4000); // shells that print nothing
      ws.onopen = () => statusRef.current("connected");
      ws.onmessage = (e) => {
        term.write(typeof e.data === "string" ? e.data : "");
        if (!announced) {
          window.clearTimeout(readyTimer);
          readyTimer = window.setTimeout(announceReady, 300);
        }
      };
      ws.onclose = (e) => {
        readyRef.current?.(null);
        if (disposed) return;
        statusRef.current(e.code === 1000 ? "exited" : "error", e.reason || undefined);
        term.writeln(`\r\n\x1b[90m[${t("terminal.sessionClosed")}${e.reason ? `: ${e.reason}` : ""}]\x1b[0m`);
      };

      const input = term.onData((d) => send({ type: "input", data: d }));
      const resize = term.onResize(({ cols, rows }) => send({ type: "resize", cols, rows }));
      fitRef.current = () => {
        if (hostRef.current?.offsetParent) fit.fit(); // skip while hidden (0×0)
      };
      const observer = new ResizeObserver(() => fitRef.current?.());
      observer.observe(hostRef.current);
      term.focus();

      cleanup = () => {
        window.clearTimeout(readyTimer);
        window.clearTimeout(fallbackTimer);
        observer.disconnect();
        input.dispose();
        resize.dispose();
        ws.close();
        term.dispose();
      };
    })();

    return () => {
      disposed = true;
      fitRef.current = null;
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (visible) requestAnimationFrame(() => fitRef.current?.());
  }, [visible]);

  return <div ref={hostRef} className={styles.xterm} />;
}
