import React from "react";
import Borders from "@dynatrace/strato-design-tokens/borders";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";

export type VolumeBucket = {
  label: string;
  pass: number;
  fail: number;
};

type Stat = { label: string; value: string; tone?: "info" | "warn" | "critical" };

type Props = {
  title: string;
  stats: Stat[];
  buckets: VolumeBucket[];
  height?: number;
  slaPercent?: number;
};

export const VolumePanel = ({
  title,
  stats,
  buckets,
  height = 220,
  slaPercent,
}: Props) => {
  const totals = buckets.map((b) => b.pass + b.fail);
  const maxTotal = Math.max(1, ...totals);

  return (
    <Flex
      flexDirection="column"
      gap={12}
      style={{
        padding: 20,
        background: Colors.Background.Surface.Default,
        border: `1px solid ${Colors.Border.Neutral.Default}`,
        borderRadius: Borders.Radius.Container.Default,
      }}
    >
      <Flex justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={8}>
        <div
          style={{
            fontSize: 11,
            letterSpacing: 0.6,
            textTransform: "uppercase",
            opacity: 0.7,
            fontWeight: 600,
          }}
        >
          {title}
        </div>
        {slaPercent !== undefined && (
          <span
            style={{
              fontSize: 20,
              fontWeight: 700,
              color:
                slaPercent >= 99
                  ? Colors.Text.Success.Default
                  : slaPercent >= 95
                  ? Colors.Text.Warning.Default
                  : Colors.Text.Critical.Default,
            }}
          >
            {slaPercent.toFixed(0)}%
          </span>
        )}
      </Flex>

      <Flex gap={32} flexWrap="wrap">
        {stats.map((s) => (
          <Flex key={s.label} flexDirection="column">
            <span
              style={{
                fontSize: 10,
                letterSpacing: 0.6,
                textTransform: "uppercase",
                opacity: 0.6,
              }}
            >
              {s.label}
            </span>
            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
                color:
                  s.tone === "critical"
                    ? Colors.Text.Critical.Default
                    : s.tone === "warn"
                    ? Colors.Text.Warning.Default
                    : "inherit",
              }}
            >
              {s.value}
            </span>
          </Flex>
        ))}
      </Flex>

      <Flex alignItems="flex-end" gap={6} style={{ height, overflowX: "auto" }}>
        {buckets.map((b, i) => {
          const total = b.pass + b.fail;
          const totalPct = (total / maxTotal) * 100;
          const passPct = total === 0 ? 0 : (b.pass / total) * 100;
          return (
            <Flex
              key={b.label}
              flexDirection="column"
              alignItems="center"
              gap={4}
              style={{ minWidth: 22, flex: 1 }}
            >
              <div
                className="bam-bar"
                style={{
                  width: "100%",
                  height: `${totalPct}%`,
                  borderRadius: 4,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  background: "rgba(239,71,71,0.85)",
                  boxShadow: "0 1px 0 rgba(0,0,0,0.15) inset",
                  animationDelay: `${i * 25}ms`,
                }}
                title={`${b.label}: ${b.pass} pass / ${b.fail} fail`}
              >
                <div
                  style={{
                    height: `${100 - passPct}%`,
                    flexShrink: 0,
                  }}
                />
                <div
                  style={{
                    height: `${passPct}%`,
                    background: "rgba(54,196,106,0.85)",
                    flexShrink: 0,
                  }}
                />
              </div>
              <span style={{ fontSize: 9, opacity: 0.5 }}>{b.label}</span>
            </Flex>
          );
        })}
      </Flex>

      <Flex gap={16}>
        <Flex gap={6} alignItems="center">
          <span style={{ width: 10, height: 10, borderRadius: 2, background: "#36c46a" }} />
          <span style={{ fontSize: 12 }}>Success</span>
        </Flex>
        <Flex gap={6} alignItems="center">
          <span style={{ width: 10, height: 10, borderRadius: 2, background: "#ef4747" }} />
          <span style={{ fontSize: 12 }}>Failed</span>
        </Flex>
      </Flex>
    </Flex>
  );
};
