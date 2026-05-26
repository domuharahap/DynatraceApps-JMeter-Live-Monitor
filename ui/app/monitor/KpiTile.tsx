import React from "react";
import Borders from "@dynatrace/strato-design-tokens/borders";
import BoxShadows from "@dynatrace/strato-design-tokens/box-shadows";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";
import { Sparkline } from "./Sparkline";
import { useCountUp } from "./hooks";
import type { KpiSpec } from "./types";

const TREND_COLOR: Record<NonNullable<KpiSpec["delta"]>["trend"], string> = {
  up: "#36c46a",
  down: "#ef4747",
  flat: "#7a8694",
};
const TREND_GLYPH: Record<NonNullable<KpiSpec["delta"]>["trend"], string> = {
  up: "↑",
  down: "↓",
  flat: "→",
};

type Props = {
  spec: KpiSpec;
  numericTarget?: number;
  format?: (n: number) => string;
};

export const KpiTile = ({ spec, numericTarget, format }: Props) => {
  const live = useCountUp(numericTarget ?? 0, 650);
  const displayValue = numericTarget != null && format ? format(live) : spec.value;
  const tileMod =
    spec.status === "down"
      ? "bam-tile-down"
      : spec.status === "degraded"
      ? "bam-tile-degraded"
      : "";

  return (
    <Flex
      flexDirection="column"
      className={tileMod}
      style={{
        position: "relative",
        flex: 1,
        minWidth: 220,
        padding: "16px 18px",
        borderRadius: Borders.Radius.Container.Default,
        background: Colors.Background.Surface.Default,
        border: `1px solid ${Colors.Border.Neutral.Default}`,
        boxShadow: BoxShadows.Surface.Raised.Rest,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: spec.accent,
        }}
      />
      <div
        style={{
          fontSize: 11,
          letterSpacing: 0.6,
          textTransform: "uppercase",
          color: Colors.Text.Neutral.Default,
          opacity: 0.7,
          marginBottom: 4,
        }}
      >
        {spec.label}
      </div>
      <Flex alignItems="baseline" gap={6}>
        <span style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.1 }}>{displayValue}</span>
        {spec.unit && (
          <span style={{ fontSize: 13, color: Colors.Text.Neutral.Default, opacity: 0.7 }}>
            {spec.unit}
          </span>
        )}
      </Flex>
      {spec.delta && (
        <div
          style={{
            marginTop: 2,
            fontSize: 11.5,
            color: TREND_COLOR[spec.delta.trend],
            fontWeight: 600,
          }}
        >
          {TREND_GLYPH[spec.delta.trend]} {spec.delta.label}
        </div>
      )}
      <div style={{ marginTop: 10 }}>
        <Sparkline data={spec.series} color={spec.accent} />
      </div>
    </Flex>
  );
};
