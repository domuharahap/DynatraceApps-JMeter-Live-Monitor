export type HealthStatus = "ok" | "degraded" | "down";

export type FlowNode = {
  id: string;
  label: string;
  sublabel?: string;
  status: HealthStatus;
  metrics: { label: string; value: string; tone?: "default" | "warning" | "critical" | "success" }[];
  hint?: string;
};

export type FlowEdge = {
  from: string;
  to: string;
  label?: string;
  rate?: number;
};

export type KpiTrend = "up" | "down" | "flat";

export type KpiSpec = {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta?: { label: string; trend: KpiTrend };
  accent: string;
  series: { timestamp: Date; value: number }[];
  status?: "ok" | "degraded" | "down";
};
