import React from "react";
import { Flex } from "@dynatrace/strato-components/layouts";
import { PanelShell } from "./PanelShell";

export type DonutSlice = {
  label: string;
  value: number;
  color: string;
};

type Props = {
  title: string;
  subtitle?: string;
  slices: DonutSlice[];
  centerLabel?: string;
  emptyHint?: string;
};

export const DonutPanel = ({
  title,
  subtitle,
  slices,
  centerLabel,
  emptyHint = "No status codes captured",
}: Props) => {
  const total = slices.reduce((acc, s) => acc + s.value, 0);
  const R = 56;
  const STROKE = 22;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <PanelShell title={title} subtitle={subtitle}>
      {total === 0 ? (
        <div style={{ fontSize: 12, opacity: 0.55, padding: "16px 0" }}>{emptyHint}</div>
      ) : (
        <Flex alignItems="center" gap={20} flexWrap="wrap">
          <div style={{ position: "relative", width: 160, height: 160, flexShrink: 0 }}>
            <svg width="160" height="160" viewBox="0 0 160 160">
              <g transform="translate(80,80) rotate(-90)">
                {slices.map((s, i) => {
                  const len = (s.value / total) * C;
                  const el = (
                    <circle
                      key={`${s.label}-${i}`}
                      r={R}
                      fill="transparent"
                      stroke={s.color}
                      strokeWidth={STROKE}
                      strokeDasharray={`${len.toFixed(2)} ${(C - len).toFixed(2)}`}
                      strokeDashoffset={(-offset).toFixed(2)}
                      style={{ transition: "stroke-dasharray 600ms ease, stroke-dashoffset 600ms ease" }}
                    />
                  );
                  offset += len;
                  return el;
                })}
              </g>
              <text
                x="80"
                y="76"
                textAnchor="middle"
                fontSize="11"
                fill="currentColor"
                opacity="0.6"
              >
                {centerLabel ?? "Total"}
              </text>
              <text
                x="80"
                y="96"
                textAnchor="middle"
                fontSize="20"
                fontWeight="700"
                fill="currentColor"
              >
                {total.toLocaleString()}
              </text>
            </svg>
          </div>
          <Flex flexDirection="column" gap={6} style={{ flex: 1, minWidth: 160 }}>
            {slices.map((s) => {
              const pct = total > 0 ? (s.value / total) * 100 : 0;
              return (
                <Flex key={s.label} justifyContent="space-between" alignItems="center" gap={8}>
                  <Flex gap={8} alignItems="center" style={{ flex: 1, minWidth: 0 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 2,
                        background: s.color,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontSize: 13,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {s.label}
                    </span>
                  </Flex>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {s.value.toLocaleString()}{" "}
                    <span style={{ opacity: 0.55, fontWeight: 400 }}>· {pct.toFixed(1)}%</span>
                  </span>
                </Flex>
              );
            })}
          </Flex>
        </Flex>
      )}
    </PanelShell>
  );
};
