import React from "react";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";
import { PanelShell } from "./PanelShell";

export type RankItem = {
  id: string;
  label: string;
  sublabel?: string;
  primary: number;
  primaryFormatted: string;
  secondary?: string;
  errorCount?: number;
};

type Props = {
  title: string;
  subtitle?: string;
  items: RankItem[];
  accent?: string;
  emptyHint?: string;
};

export const RankingPanel = ({
  title,
  subtitle,
  items,
  accent = "#7c5cff",
  emptyHint = "No data for the current selection",
}: Props) => {
  const max = Math.max(1, ...items.map((i) => i.primary));
  return (
    <PanelShell title={title} subtitle={subtitle}>
      {items.length === 0 ? (
        <div style={{ fontSize: 12, opacity: 0.55, padding: "16px 0" }}>{emptyHint}</div>
      ) : (
        <Flex flexDirection="column" gap={8}>
          {items.map((it, i) => {
            const pct = Math.max(2, (it.primary / max) * 100);
            const danger = (it.errorCount ?? 0) > 0;
            return (
              <Flex key={it.id || `${it.label}-${i}`} flexDirection="column" gap={4}>
                <Flex justifyContent="space-between" alignItems="baseline" gap={8}>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                    title={it.label}
                  >
                    {it.label}
                    {it.sublabel && (
                      <span style={{ marginLeft: 6, fontSize: 11, opacity: 0.55, fontWeight: 400 }}>
                        {it.sublabel}
                      </span>
                    )}
                  </span>
                  <Flex gap={8} alignItems="baseline">
                    {it.secondary && (
                      <span style={{ fontSize: 11, opacity: 0.6 }}>{it.secondary}</span>
                    )}
                    <span
                      style={{
                        fontVariantNumeric: "tabular-nums",
                        fontWeight: 700,
                        fontSize: 13,
                        color: danger ? Colors.Text.Critical.Default : "inherit",
                      }}
                    >
                      {it.primaryFormatted}
                    </span>
                  </Flex>
                </Flex>
                <div
                  style={{
                    width: "100%",
                    height: 6,
                    borderRadius: 999,
                    background: "rgba(125,125,140,0.12)",
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: "100%",
                      background: danger
                        ? "linear-gradient(90deg, #ef4747, #c62239)"
                        : `linear-gradient(90deg, ${accent}, ${accent}cc)`,
                      transition: "width 600ms ease",
                    }}
                  />
                </div>
              </Flex>
            );
          })}
        </Flex>
      )}
    </PanelShell>
  );
};
