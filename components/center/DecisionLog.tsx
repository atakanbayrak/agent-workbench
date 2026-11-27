"use client";

import { Button } from "@motif-ui/react";
import { useModal } from "../../hooks/useModal";
import type { DecisionRecord } from "../../lib/types";
import DecisionHistoryModal from "../modals/decision-history/DecisionHistoryModal";
import styles from "./CenterPanel.module.css";
import { useT } from "../providers/I18nProvider";

/** One compact line in the graph; the full history (questions + answers) opens in a popup. */
export default function DecisionLog({ decisions }: { decisions: DecisionRecord[] }) {
  const t = useT();
  const history = useModal("decision-history");
  if (decisions.length === 0) return null;
  const pending = decisions.filter((d) => d.status === "pending").length;
  return (
    <>
      <section className={styles.decisionLog}>
        <h3>{t("center.decisionHistory")}</h3>
        <span className="muted small">
          {t("center.decisionCount", { n: decisions.length })}
          {pending ? t("center.decisionPending", { n: pending }) : ""}
        </span>
        <div className="spacer" />
        <Button size="sm" shape="outline" variant="secondary" icon="history" label={t("center.inspect")} onClick={() => history.open()} />
      </section>
      <DecisionHistoryModal key={history.key} open={history.isOpen} decisions={decisions} onClose={history.close} />
    </>
  );
}
