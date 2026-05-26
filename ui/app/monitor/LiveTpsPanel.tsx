import React, { useId, useMemo } from "react";
import Borders from "@dynatrace/strato-design-tokens/borders";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";
import type { Point } from "./hooks";

type Series = {
  id: string;
  label: string;
  color: string;
  data: Point[];
};

type Stat = { label: string; value: string; unit?: string; tone?: "info" | "warn" };

type Props = {
  title: string;
  subtitle?: string;
  stats: Stat[];
  series: Series[];
  height?: number;
  liveBadge?: string;
  error?: Error | null;
  isLoading?: boolean;
};

export const LiveTpsPanel = ({
  title,
  subtitle,
  stats,
  series,
  height = 220,
  liveBadge = "Live · 1 min refresh",
  error,
  isLoading,
}: Props) => {
  const gid = useId();
  const allPoints = series.flatMap((s) => s.data);
  const max = Math.max(1, ...allPoints.map((p) => p.value));
  const min = Math.min(0, ...allPoints.map((p) => p.value));
  const span = max - min || 1;
  const N = series[0]?.data.length ?? 1;
  const w = 100; // viewBox uses % so SVG scales
  const stepX = w / Math.max(1, N - 1);

  const paths = useMemo(() => {
    return series.map((s) => {
      const pts = s.data.map((p, i) => {
        const x = i * stepX;
        const y = height - ((p.value - min) / span) * (height - 16) - 8;
        return { x, y };
      });
      const line = pts
        .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(3)},${p.y.toFixed(2)}`)
        .join(" ");
      const area = `${line} L${pts[pts.length - 1]?.x.toFixed(3)},${height} L0,${height} Z`;
      return { line, area, color: s.color, id: s.id };
    });
  }, [series, stepX, height, min, span]);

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
        <Flex flexDirection="column">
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
          {subtitle && <div style={{ fontSize: 12, opacity: 0.6 }}>{subtitle}</div>}
        </Flex>
        {liveBadge && (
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
            <span
              className="bam-live-dot"
              style={{ background: "#36c46a" }}
            />
            {liveBadge}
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
            <Flex alignItems="baseline" gap={4}>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color:
                    s.tone === "warn" ? Colors.Text.Warning.Default : "inherit",
                }}
              >
                {s.value}
              </span>
              {s.unit && <span style={{ fontSize: 11, opacity: 0.6 }}>{s.unit}</span>}
            </Flex>
          </Flex>
        ))}
      </Flex>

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
      ) : allPoints.length === 0 ? (
        <div style={{ fontSize: 12, opacity: 0.55, padding: "16px 0", textAlign: "center" }}>
          {isLoading ? "Loading…" : "No data points returned for the current filters / timeframe"}
        </div>
      ) : null}

      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${w} ${height}`}
        preserveAspectRatio="none"
        style={{ display: "block" }}
      >
        <defs>
          {paths.map((p) => (
            <linearGradient
              id={`${gid}-${p.id}`}
              key={`grad-${p.id}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={p.color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={p.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        {/* horizontal gridlines */}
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
        {paths.map((p) => (
          <g key={p.id}>
            <path d={p.area} fill={`url(#${gid}-${p.id})`} />
            <path
              d={p.line}
              fill="none"
              stroke={p.color}
              strokeWidth={1.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        ))}
      </svg>

      <Flex gap={16} flexWrap="wrap">
        {series.map((s) => (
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
          </Flex>
        ))}
      </Flex>
    </Flex>
  );
};
