"use client";

import { createContext, useContext } from "react";
import type { PendingDecision } from "../../../lib/types";

/** What the interactive graph cards can do. Provided by the Workbench while a task runs. */
export interface GraphActions {
  openDecision: (decision: PendingDecision) => void;
  openReview: () => void;
  openIde: () => void;
  openPr: () => void;
}

export const GraphActionsContext = createContext<GraphActions | null>(null);
export const useGraphActions = () => useContext(GraphActionsContext);
