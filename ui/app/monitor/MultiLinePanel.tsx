import React, { useId, useMemo } from "react";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";
import { PanelShell } from "./PanelShell";

export type LineSeries = {
  id: string;
  label: string;
  color: string;
  data: { timestamp: Date; value: number }[];
};

type Props = {
  title: string;
  subtitle?: string;
  series: LineSeries[];
  height?: number;
  yFormatter?: (v: number) => string;
  fill?: boolean;
  thresholdLine?: { value: number; label?: string; color?: string };
  emptyHint?: string;
  liveBadge?: string;
  error?: Error | null;
};

export const MultiLinePanel = ({
  title,
  subtitle,
  series,
  height = 200,
  yFormatter,
  fill = false,
  thresholdLine,
  emptyHint = "No data points yet",
  liveBadge,
  error,
}: Props) => {
  const gid = useId();
  const allPoints = series.flatMap((s) => s.data);
  const hasData = allPoints.length > 0;
  const max = Math.max(1, ...allPoints.map((p) => p.value));
  const min = Math.min(0, ...allPoints.map((p) => p.value));
  const span = max - min || 1;
  const w = 100;

  const lines = useMemo(() => {
    return series.map((s) => {
      if (s.data.length === 0) return { line: "", area: "", id: s.id, color: s.color };
      const N = s.data.length;
      const stepX = N === 1 ? 0 : w / (N - 1);
      const pts = s.data.map((p, i) => {
        const x = i * stepX;
        const y = height - ((p.value - min) / span) * (height - 16) - 8;
        return { x, y };
      });
      const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(3)},${p.y.toFixed(2)}`).join(" ");
      const last = pts[pts.length - 1];
      const area = `${line} L${last.x.toFixed(3)},${height} L0,${height} Z`;
      return { line, area, id: s.id, color: s.color };
    });
  }, [series, height, min, span]);

  const thresholdY =
    thresholdLine != null
      ? height - ((thresholdLine.value - min) / span) * (height - 16) - 8
      : null;

  return (
    <PanelShell
      title={title}
      subtitle={subtitle}
      right={
        liveBadge ? (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 999,
              background: "rgba(54,196,106,0.14)",
              border: "1px solid rgba(54,196,106,0.45)",
              color: "#36c46a",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 0.4,
              textTransform: "uppercase",
            }}
          >
            <span className="bam-live-dot" style={{ background: "#36c46a" }} />
            {liveBadge}
          </span>
        ) : undefined
      }
    >
      {error ? (
        <div
          style={{
            padding: "12px 14px",
            border: "1px solid rgba(239,71,71,0.45)",
            background: "rgba(239,71,71,0.08)",
            borderRadius: 6,
            color: Colors.Text.Critical.Default,
            fontSize: 12,
            fontFamily: "monospace",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          Query error: {error.message}
        </div>
      ) : !hasData ? (
        <div style={{ fontSize: 12, opacity: 0.55, padding: "16px 0" }}>{emptyHint}</div>
      ) : (
        <>
          <svg
            width="100%"
            height={height}
            viewBox={`0 0 ${w} ${height}`}
            preserveAspectRatio="none"
            style={{ display: "block" }}
          >
            <defs>
              {fill &&
                lines.map((l) => (
                  <linearGradient id={`${gid}-${l.id}`} key={`grad-${l.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={l.color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={l.color} stopOpacity={0} />
                  </linearGradient>
                ))}
            </defs>
            {[0.25, 0.5, 0.75].map((t) => (
              <line
                key={t}
                x1="0"
                x2={w}
                y1={height * t}
                y2={height * t}
                stroke={Colors.Border.Neutral.Default}
                strokeOpacity={0.25}
                strokeDasharray="2 4"
              />
            ))}
            {thresholdY != null && (
              <line
                x1="0"
                x2={w}
                y1={thresholdY}
                y2={thresholdY}
                stroke={thresholdLine?.color ?? "#ef4747"}
                strokeOpacity={0.55}
                strokeDasharray="3 3"
              />
            )}
            {lines.map((l) => (
              <g key={l.id}>
                {fill && l.area && <path d={l.area} fill={`url(#${gid}-${l.id})`} />}
                {l.line && (
                  <path
                    d={l.line}
                    fill="none"
                    stroke={l.color}
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}
              </g>
            ))}
          </svg>

          <Flex gap={16} flexWrap="wrap">
            {series.map((s) => {
              const lastVal = s.data[s.data.length - 1]?.value;
              return (
                <Flex key={s.id} gap={6} alignItems="center">
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 50,
                      background: s.color,
                      display: "inline-block",
                    }}
                  />
                  <span style={{ fontSize: 12, opacity: 0.85 }}>{s.label}</span>
                  {lastVal != null && (
                    <span style={{ fontSize: 11, opacity: 0.6, fontVariantNumeric: "tabular-nums" }}>
                      · {yFormatter ? yFormatter(lastVal) : lastVal.toFixed(1)}
                    </span>
                  )}
                </Flex>
              );
            })}
          </Flex>
        </>
      )}
    </PanelShell>
  );
};
