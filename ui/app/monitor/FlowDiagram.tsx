import React, { useId } from "react";
import Borders from "@dynatrace/strato-design-tokens/borders";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";
import type { FlowNode, FlowEdge, HealthStatus } from "./types";

const STATUS_COLOR: Record<HealthStatus, { ring: string; dot: string; tint: string }> = {
  ok:       { ring: "#36c46a", dot: "#36c46a", tint: "rgba(54,196,106,0.10)" },
  degraded: { ring: "#f4a300", dot: "#f4a300", tint: "rgba(244,163,0,0.10)" },
  down:     { ring: "#ef4747", dot: "#ef4747", tint: "rgba(239,71,71,0.10)" },
};

const NODE_W = 200;
const NODE_H = 138;
const GAP = 96;

type Props = {
  title: string;
  groupLabel?: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  onNodeClick?: (id: string) => void;
  animated?: boolean;
};

export const FlowDiagram = ({
  title,
  groupLabel,
  nodes,
  edges,
  onNodeClick,
  animated = true,
}: Props) => {
  const gid = useId();
  const width = nodes.length * NODE_W + (nodes.length - 1) * GAP;
  const height = NODE_H + 80;
  const nodeX = (i: number) => i * (NODE_W + GAP);
  const indexOf = (id: string) => nodes.findIndex((n) => n.id === id);

  return (
    <Flex
      flexDirection="column"
      gap={12}
      style={{
        padding: 24,
        background: Colors.Background.Surface.Default,
        border: `1px solid ${Colors.Border.Neutral.Default}`,
        borderRadius: Borders.Radius.Container.Default,
      }}
    >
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

      <div
        style={{
          width: "100%",
          overflowX: "auto",
          paddingBottom: 8,
        }}
      >
        <div
          style={{
            position: "relative",
            width: `${width}px`,
            margin: "0 auto",
            minHeight: height,
          }}
        >
          {/* SVG layer for connectors and traveling particles */}
          <svg
            width={width}
            height={NODE_H}
            style={{
              position: "absolute",
              top: 22,
              left: 0,
              pointerEvents: "none",
              overflow: "visible",
            }}
          >
            <defs>
              <marker
                id={`${gid}-arrow`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L10,5 L0,10 z" fill="#7a8694" />
              </marker>
            </defs>

            {edges.map((e, i) => {
              const fromIdx = indexOf(e.from);
              const toIdx = indexOf(e.to);
              if (fromIdx < 0 || toIdx < 0) return null;
              const y = NODE_H / 2;
              const x1 = nodeX(fromIdx) + NODE_W;
              const x2 = nodeX(toIdx);
              const pathId = `${gid}-edge-${i}`;
              const pathD = `M ${x1} ${y} L ${x2} ${y}`;
              const particleColor =
                nodes[toIdx]?.status === "down"
                  ? "#ef4747"
                  : nodes[toIdx]?.status === "degraded"
                  ? "#f4a300"
                  : "#1496ff";

              return (
                <g key={pathId}>
                  <path
                    id={pathId}
                    d={pathD}
                    fill="none"
                    stroke="#7a8694"
                    strokeOpacity={0.55}
                    strokeWidth={1.5}
                  />
                  <path
                    d={pathD}
                    fill="none"
                    stroke={particleColor}
                    strokeOpacity={animated ? 0.85 : 0.35}
                    strokeWidth={1.5}
                    className={animated ? "bam-flow-path" : undefined}
                    markerEnd={`url(#${gid}-arrow)`}
                  />
                  {e.label && (
                    <text
                      x={(x1 + x2) / 2}
                      y={y - 8}
                      textAnchor="middle"
                      fontSize={10}
                      fill={Colors.Text.Neutral.Default}
                      opacity={0.7}
                    >
                      {e.label}
                    </text>
                  )}
                  {animated &&
                    [0, 0.5].map((delay, k) => (
                      <circle
                        key={k}
                        r={3.6}
                        fill={particleColor}
                        style={{
                          filter: "drop-shadow(0 0 4px " + particleColor + ")",
                        }}
                      >
                        <animateMotion
                          dur="2.4s"
                          repeatCount="indefinite"
                          begin={`${delay * 2.4}s`}
                          path={pathD}
                        />
                      </circle>
                    ))}
                </g>
              );
            })}
          </svg>

          {/* Group bracket */}
          {groupLabel && nodes.length >= 3 && (
            <div
              style={{
                position: "absolute",
                left: nodeX(1) - 18,
                width: NODE_W * 2 + GAP + 36,
                top: 0,
                bottom: 0,
                border: "1px dashed rgba(20,150,255,0.45)",
                borderRadius: 14,
                background: "rgba(20,150,255,0.04)",
                pointerEvents: "none",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: -10,
                  left: 14,
                  padding: "2px 8px",
                  background: Colors.Background.Surface.Default,
                  border: "1px solid rgba(20,150,255,0.45)",
                  borderRadius: 999,
                  fontSize: 10,
                  letterSpacing: 0.6,
                  color: "#1496ff",
                  fontWeight: 700,
                  textTransform: "uppercase",
                }}
              >
                {groupLabel}
              </div>
            </div>
          )}

          {/* Nodes */}
          {nodes.map((n, i) => {
            const tone = STATUS_COLOR[n.status];
            return (
              <button
                key={n.id}
                onClick={() => onNodeClick?.(n.id)}
                style={{
                  position: "absolute",
                  top: 22,
                  left: nodeX(i),
                  width: NODE_W,
                  height: NODE_H,
                  padding: 12,
                  textAlign: "left",
                  cursor: onNodeClick ? "pointer" : "default",
                  background: Colors.Background.Surface.Default,
                  border: `1px solid ${tone.ring}`,
                  borderRadius: 10,
                  boxShadow: `0 0 0 1px ${tone.ring}33, 0 8px 24px rgba(0,0,0,0.18)`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  color: "inherit",
                }}
              >
                <Flex justifyContent="space-between" alignItems="center">
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{n.label}</div>
                  <span
                    className={animated ? "bam-live-dot" : undefined}
                    style={
                      { "--bam-dot-color": tone.dot, background: tone.dot } as React.CSSProperties
                    }
                  />
                </Flex>
                {n.sublabel && (
                  <div style={{ fontSize: 11, opacity: 0.65 }}>{n.sublabel}</div>
                )}
                <div style={{ marginTop: 4, display: "grid", gap: 3, fontSize: 12 }}>
                  {n.metrics.map((m) => (
                    <Flex
                      key={m.label}
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <span style={{ opacity: 0.7 }}>{m.label}</span>
                      <span
                        style={{
                          fontVariantNumeric: "tabular-nums",
                          fontWeight: 600,
                          color:
                            m.tone === "critical"
                              ? Colors.Text.Critical.Default
                              : m.tone === "warning"
                              ? Colors.Text.Warning.Default
                              : m.tone === "success"
                              ? Colors.Text.Success.Default
                              : "inherit",
                        }}
                      >
                        {m.value}
                      </span>
                    </Flex>
                  ))}
                </div>
                {n.hint && (
                  <div
                    style={{
                      marginTop: "auto",
                      fontSize: 10,
                      opacity: 0.5,
                      textAlign: "center",
                    }}
                  >
                    ↘ {n.hint}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Flex>
  );
};
