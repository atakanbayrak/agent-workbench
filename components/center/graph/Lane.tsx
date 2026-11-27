import type { Step } from "../../../lib/types";
import ChainChip from "./ChainChip";
import DecisionNode from "./DecisionNode";
import StepNode from "./StepNode";
import styles from "./Graph.module.css";

/** One step as a horizontal lane: step → prompt → commit → … (→ decision). */
export default function Lane({ step }: { step: Step }) {
  const edge =
    step.status === "running"
      ? styles.edgeRunning
      : step.status === "decision"
        ? styles.edgeDecision
        : step.status === "waiting"
          ? styles.edgeWaiting
          : styles.edgeDone;

  return (
    <div className={`${styles.lane} ${step.decision ? styles.laneTop : ""}`}>
      <span className={`${styles.edge} ${styles.edgeBranch}`} />
      <StepNode step={step} />
      {step.chain.map((node, i) => (
        <span key={i} className={styles.segment}>
          <span className={`${styles.edge} ${edge}`} />
          <ChainChip node={node} />
        </span>
      ))}
      {step.decision && (
        <>
          <span className={`${styles.edge} ${styles.edgeDecision}`} />
          <DecisionNode decision={step.decision} />
        </>
      )}
    </div>
  );
}
