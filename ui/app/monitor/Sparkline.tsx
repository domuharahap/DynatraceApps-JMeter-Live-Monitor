import React, { useId, useMemo } from "react";

type Props = {
  data: { timestamp: Date; value: number }[];
  color: string;
  height?: number;
  width?: number;
  fillOpacity?: number;
};

export const Sparkline = ({
  data,
  color,
  height = 36,
  width = 220,
  fillOpacity = 0.22,
}: Props) => {
  const gradId = useId();
  const { path, area, last } = useMemo(() => {
    if (data.length < 2) return { path: "", area: "", last: { x: 0, y: height / 2 } };
    const values = data.map((d) => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const stepX = width / (data.length - 1);
    const pts = data.map((d, i) => {
      const x = i * stepX;
      const y = height - ((d.value - min) / span) * (height - 4) - 2;
      return { x, y };
    });
    const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
    const area = `${path} L${pts[pts.length - 1].x.toFixed(2)},${height} L0,${height} Z`;
    return { path, area, last: pts[pts.length - 1] };
  }, [data, width, height]);

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      style={{ display: "block" }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={fillOpacity} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradId})`} />
      <path
        className="bam-spark-line"
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={last.x} cy={last.y} r={2.6} fill={color}>
        <animate attributeName="r" values="2.6;4;2.6" dur="1.4s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
};
