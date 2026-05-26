import React from "react";
import Colors from "@dynatrace/strato-design-tokens/colors";
import type { HealthStatus } from "./types";

const TONE: Record<HealthStatus, { dot: string; text: string; bg: string; border: string }> = {
  ok: {
    dot: "#36c46a",
    text: Colors.Text.Success.Default,
    bg: "rgba(54,196,106,0.12)",
    border: "rgba(54,196,106,0.4)",
  },
  degraded: {
    dot: "#f4a300",
    text: Colors.Text.Warning.Default,
    bg: "rgba(244,163,0,0.14)",
    border: "rgba(244,163,0,0.45)",
  },
  down: {
    dot: "#ef4747",
    text: Colors.Text.Critical.Default,
    bg: "rgba(239,71,71,0.14)",
    border: "rgba(239,71,71,0.5)",
  },
};

type Props = {
  status: HealthStatus;
  label: string;
  pulse?: boolean;
};

export const StatusPill = ({ status, label, pulse = true }: Props) => {
  const tone = TONE[status];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "4px 10px",
        borderRadius: 999,
        background: tone.bg,
        border: `1px solid ${tone.border}`,
        color: tone.text,
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: 0.4,
        textTransform: "uppercase",
      }}
    >
      <span
        className={pulse ? "bam-live-dot" : undefined}
        style={
          {
            "--bam-dot-color": tone.dot,
            background: tone.dot,
          } as React.CSSProperties
        }
      />
      {label}
    </span>
  );
};
