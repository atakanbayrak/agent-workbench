"use client";

import { MotifProvider } from "@motif-ui/react";

/**
 * Motif UI setup.
 * - Icons passed by name (e.g. "add", "search") are Material Symbols ligatures;
 *   the font is loaded in app/layout.tsx.
 * - Compact defaults so components fit the dense IntelliJ-style layout.
 * - Modals are closable (outside click, Escape, ×).
 */
export default function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotifProvider
      locale="tr"
      baseIconClass="material-symbols-outlined"
      componentDefaults={{
        Button: { size: "sm" },
        IconButton: { size: "sm" },
        InputText: { size: "sm" },
        Textarea: { size: "sm" },
        Chip: { size: "xs" },
        Link: { size: "sm" },
        // Close on outside click / Escape (and show the × button) everywhere.
        Modal: { closable: true },
      }}
    >
      {children}
    </MotifProvider>
  );
}
