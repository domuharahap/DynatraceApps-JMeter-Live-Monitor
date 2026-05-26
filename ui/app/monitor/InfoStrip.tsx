import React from "react";
import Borders from "@dynatrace/strato-design-tokens/borders";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";

export type InfoItem = {
  label: string;
  value: string;
  tone?: "default" | "warning" | "critical" | "success" | "info";
  hint?: string;
};

const TONE: Record<NonNullable<InfoItem["tone"]>, string> = {
  default: "inherit",
  info: "#1496ff",
  success: "#36c46a",
  warning: "#f4a300",
  critical: "#ef4747",
};

type Props = {
  items: InfoItem[];
};

export const InfoStrip = ({ items }: Props) => {
  return (
    <Flex
      gap={0}
      flexWrap="wrap"
      style={{
        background: Colors.Background.Surface.Default,
        border: `1px solid ${Colors.Border.Neutral.Default}`,
        borderRadius: Borders.Radius.Container.Default,
        overflow: "hidden",
      }}
    >
      {items.map((it, i) => (
        <Flex
          key={`${it.label}-${i}`}
          flexDirection="column"
          gap={2}
          style={{
            flex: 1,
            minWidth: 140,
            padding: "12px 16px",
            borderLeft: i === 0 ? "none" : `1px solid ${Colors.Border.Neutral.Default}`,
          }}
        >
          <span
            style={{
              fontSize: 10,
              letterSpacing: 0.6,
              textTransform: "uppercase",
              opacity: 0.6,
            }}
          >
            {it.label}
          </span>
          <span
            style={{
              fontSize: 18,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              color: TONE[it.tone ?? "default"],
            }}
          >
            {it.value}
          </span>
          {it.hint && (
            <span style={{ fontSize: 10, opacity: 0.5 }}>{it.hint}</span>
          )}
        </Flex>
      ))}
    </Flex>
  );
};
