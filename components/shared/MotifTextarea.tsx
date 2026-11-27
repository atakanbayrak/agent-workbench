"use client";

import { useState } from "react";
import { Textarea } from "@motif-ui/react";

type Props = Omit<React.ComponentProps<typeof Textarea>, "value" | "onChange"> & {
  defaultValue?: string;
  onChange: (value: string) => void;
};

/**
 * Motif's Textarea keeps its own state *and* re-syncs from `value` in an effect.
 * Fed a controlled value, the two race while typing (characters get dropped and
 * React can hit "Maximum update depth exceeded"). So we pass the value once and
 * only listen to changes. To reset it, remount with a new `key`.
 */
export default function MotifTextarea({ defaultValue = "", onChange, ...rest }: Props) {
  const [initial] = useState(defaultValue);
  return <Textarea {...rest} value={initial} onChange={(v) => onChange(typeof v === "string" ? v : "")} />;
}
