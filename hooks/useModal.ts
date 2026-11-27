"use client";

import { useCallback, useState } from "react";

/**
 * Open/close state for a modal, plus a `key` that changes on every open.
 * Render the modal with `key={modal.key}` so each opening starts from fresh
 * internal state, while closing keeps the same instance (exit animation plays).
 * `data` carries an optional argument from `open(data)`, e.g. the initial view.
 */
export function useModal<T = undefined>(name: string) {
  const [state, setState] = useState<{ isOpen: boolean; n: number; data?: T }>({ isOpen: false, n: 0 });

  const open = useCallback((data?: T) => setState((s) => ({ isOpen: true, n: s.n + 1, data })), []);
  const close = useCallback(() => setState((s) => ({ ...s, isOpen: false })), []);

  return { isOpen: state.isOpen, key: `${name}-${state.n}`, data: state.data, open, close };
}
