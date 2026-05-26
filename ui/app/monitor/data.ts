import { useMemo } from "react";
import { useDql } from "@dynatrace-sdk/react-hooks";
import { rangeToTimeframe } from "./hooks";
import { useTimeframe } from "./TimeframeContext";
import {
  Q_DT_TEST_NAMES,
  Q_TEST_PLANS,
  qDtHosts,
  qDtKpis,
  qDtPerStep,
  qDtProcessGroups,
  qDtRunIds,
  qDtRunMeta,
  qDtScripts,
  qDtSeries,
  qDtSteps,
  qDtTopHosts,
  qDtTopServices,
  qHostMetric,
  qHttpStatusDistribution,
  qPerLabel,
  qPercentileSeries,
  qPercentileSummary,
  qProcessMetric,
  qRunMeta,
  qScripts,
  qSlowestSteps,
  qSpansTier,
  qSpansTimeSeries,
  qSteps,
  qSummaryAreaSeries,
  qSummaryKpis,
  qSummaryTimeSeries,
  qTestRuns,
  qTopFailingSteps,
  withTimeframe,
  type DtSelection,
  type RunSelection,
} from "./queries";

/** Read the app-wide time range and convert to a stable inline DQL timeframe.
 *  Used by every hook below to wrap its query. */
function useTf() {
  const { range } = useTimeframe();
  return useMemo(() => rangeToTimeframe(range), [range]);
}

const FILTER_REFRESH_MS = 30_000;
const KPI_REFRESH_MS = 15_000;
const SERIES_REFRESH_MS = 5_000;

type Row = Record<string, unknown>;
const numOf = (v: unknown): number => {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
};
const strOf = (v: unknown): string => {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return "";
};

export function useTestPlans() {
  const tf = useTf();
  const q = useDql<Row>(withTimeframe(Q_TEST_PLANS, tf), { refetchInterval: FILTER_REFRESH_MS });
  const plans = useMemo(
    () => (q.data?.records ?? []).map((r) => strOf(r["name"])).filter(Boolean),
    [q.data],
  );
  return { plans, isLoading: q.isLoading, error: q.error };
}

export type TestRun = {
  startTime: string;
  endTime: string;
  vu: number;
  ramp: number;
  loops: number;
  samples: number;
  durationMs: number;
};

export function useTestRuns(plan?: string) {
  const tf = useTf();
  const q = useDql<Row>(withTimeframe(plan ? qTestRuns(plan) : Q_TEST_PLANS, tf), {
    enabled: !!plan,
    refetchInterval: FILTER_REFRESH_MS,
  });
  const runs: TestRun[] = useMemo(() => {
    if (!plan) return [];
    return (q.data?.records ?? []).map((r) => ({
      startTime: strOf(r["run_start"]),
      endTime: strOf(r["run_end"]),
      vu: numOf(r["vu"]),
      ramp: numOf(r["ramp"]),
      loops: numOf(r["loops"]),
      samples: numOf(r["samples"]),
      durationMs: numOf(r["duration_ms"]),
    }));
  }, [q.data, plan]);
  return { runs, isLoading: q.isLoading, error: q.error };
}

export function useScripts(sel: RunSelection) {
  const tf = useTf();
  const ready = !!sel.plan && !!sel.run;
  const q = useDql<Row>(withTimeframe(ready ? qScripts(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: FILTER_REFRESH_MS,
  });
  const scripts = useMemo(
    () => (ready ? (q.data?.records ?? []).map((r) => strOf(r["name"])).filter(Boolean) : []),
    [q.data, ready],
  );
  return { scripts, isLoading: q.isLoading, error: q.error };
}

export function useSteps(sel: RunSelection) {
  const tf = useTf();
  const ready = !!sel.plan && !!sel.run;
  const q = useDql<Row>(withTimeframe(ready ? qSteps(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: FILTER_REFRESH_MS,
  });
  const steps = useMemo(
    () => (ready ? (q.data?.records ?? []).map((r) => strOf(r["name"])).filter(Boolean) : []),
    [q.data, ready],
  );
  return { steps, isLoading: q.isLoading, error: q.error };
}

export type SummaryKpis = {
  totalSamples: number;
  avgResponseMs: number;
  maxResponseMs: number;
  errors: number;
  throughputPerSec: number;
  successRatePct: number;
  errorRatePct: number;
};

export function useSummaryKpis(sel: RunSelection): {
  kpis?: SummaryKpis;
  isLoading: boolean;
  error: Error | null;
} {
  const tf = useTf();
  const ready = !!sel.plan && !!sel.run;
  const q = useDql<Row>(withTimeframe(ready ? qSummaryKpis(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const kpis = useMemo<SummaryKpis | undefined>(() => {
    if (!ready) return undefined;
    const r = q.data?.records?.[0];
    if (!r) return undefined;
    const successRatePct = numOf(r["SuccessRatePct"]);
    return {
      totalSamples: numOf(r["TotalSamples"]),
      avgResponseMs: numOf(r["AvgResponseMs"]),
      maxResponseMs: numOf(r["MaxResponseMs"]),
      errors: numOf(r["Errors"]),
      throughputPerSec: numOf(r["ThroughputPerSec"]),
      successRatePct,
      errorRatePct: Math.max(0, 100 - successRatePct),
    };
  }, [q.data, ready]);
  return { kpis, isLoading: q.isLoading, error: q.error };
}

export type RunMeta = {
  vu: number;
  rampSec: number;
  loops: number;
  totalSamples: number;
  startTime: string;
  endTime: string;
  durationMs: number;
};

export function useRunMeta(sel: RunSelection): {
  meta?: RunMeta;
  isLoading: boolean;
  error: Error | null;
} {
  const tf = useTf();
  const ready = !!sel.plan && !!sel.run;
  const q = useDql<Row>(withTimeframe(ready ? qRunMeta(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const meta = useMemo<RunMeta | undefined>(() => {
    if (!ready) return undefined;
    const r = q.data?.records?.[0];
    if (!r) return undefined;
    return {
      vu: numOf(r["VUs"]),
      rampSec: numOf(r["RampSec"]),
      loops: numOf(r["Loops"]),
      totalSamples: numOf(r["TotalSamples"]),
      startTime: strOf(r["StartTime"]),
      endTime: strOf(r["EndTime"]),
      durationMs: numOf(r["DurationMs"]),
    };
  }, [q.data, ready]);
  return { meta, isLoading: q.isLoading, error: q.error };
}

export type TierMetrics = {
  requestCount: number;
  avgResponseMs: number;
  p95ResponseMs: number;
  errorCount: number;
  cpuMs: number;
  cpuSelfMs: number;
  dbTimeMs: number;
  dbRows: number;
};

export function useSpansTier(sel: RunSelection): {
  tier?: TierMetrics;
  isLoading: boolean;
  error: Error | null;
} {
  const tf = useTf();
  const ready = !!sel.plan;
  const q = useDql<Row>(withTimeframe(ready ? qSpansTier(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const tier = useMemo<TierMetrics | undefined>(() => {
    if (!ready) return undefined;
    const r = q.data?.records?.[0];
    if (!r) return undefined;
    return {
      requestCount: numOf(r["RequestCount"]),
      avgResponseMs: numOf(r["AvgResponseNs"]) / 1_000_000,
      p95ResponseMs: numOf(r["P95ResponseNs"]) / 1_000_000,
      errorCount: numOf(r["ErrorCount"]),
      cpuMs: numOf(r["CpuNs"]) / 1_000_000,
      cpuSelfMs: numOf(r["CpuSelfNs"]) / 1_000_000,
      dbTimeMs: numOf(r["DbTimeNs"]) / 1_000_000,
      dbRows: numOf(r["DbRows"]),
    };
  }, [q.data, ready]);
  return { tier, isLoading: q.isLoading, error: q.error };
}

export type TimeBucket = {
  timestamp: Date;
  throughput: number;
  avgResponseMs: number;
  errorCount: number;
  activeUsers: number;
};

const TIMESTAMP_FIELDS = ["start_time", "timestamp"];
const pickTimestamp = (r: Row): Date => {
  for (const f of TIMESTAMP_FIELDS) {
    const v = r[f];
    if (v) {
      const d = new Date(v as string);
      if (!Number.isNaN(d.getTime())) return d;
    }
  }
  return new Date();
};

export function useSpansSeries(sel: RunSelection, bucket = "1m") {
  const tf = useTf();
  const ready = !!sel.plan;
  const q = useDql<Row>(withTimeframe(ready ? qSpansTimeSeries(sel, bucket) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: SERIES_REFRESH_MS,
  });
  const buckets: TimeBucket[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      timestamp: pickTimestamp(r),
      throughput: numOf(r["Throughput"]),
      avgResponseMs: numOf(r["AvgResponseNs"]) / 1_000_000,
      errorCount: numOf(r["ErrorCount"]),
      activeUsers: numOf(r["ActiveUsers"]),
    }));
  }, [q.data, ready]);
  return { buckets, isLoading: q.isLoading, error: q.error, isStale: q.isStale };
}

export function useSummarySeries(sel: RunSelection, bucket = "1m") {
  const tf = useTf();
  const ready = !!sel.plan && !!sel.run;
  const q = useDql<Row>(withTimeframe(ready ? qSummaryTimeSeries(sel, bucket) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: SERIES_REFRESH_MS,
  });
  const buckets: TimeBucket[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      timestamp: pickTimestamp(r),
      throughput: numOf(r["Throughput"]),
      avgResponseMs: numOf(r["AvgResponseMs"]),
      errorCount: numOf(r["ErrorCount"]),
      activeUsers: numOf(r["ActiveUsers"]),
    }));
  }, [q.data, ready]);
  return { buckets, isLoading: q.isLoading, error: q.error };
}

/* ============================================================
 * Dynatrace POV hooks (spans + metrics)
 * ============================================================ */

export function useDtTestNames() {
  const tf = useTf();
  const q = useDql<Row>(withTimeframe(Q_DT_TEST_NAMES, tf), { refetchInterval: FILTER_REFRESH_MS });
  const names = useMemo(
    () => (q.data?.records ?? []).map((r) => strOf(r["name"])).filter(Boolean),
    [q.data],
  );
  return { names, isLoading: q.isLoading, error: q.error };
}

export type DtRun = { id: string; firstSeen: string };

export function useDtRunIds(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtRunIds(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: FILTER_REFRESH_MS,
  });
  const runs: DtRun[] = useMemo(
    () =>
      ready
        ? (q.data?.records ?? [])
            .map((r) => ({ id: strOf(r["id"]), firstSeen: strOf(r["first_seen"]) }))
            .filter((r) => r.id)
        : [],
    [q.data, ready],
  );
  return { runs, isLoading: q.isLoading, error: q.error };
}

export type DtRunMeta = {
  startTime: string;
  endTime: string;
  durationMs: number;
  activeUsers: number;
  requestCount: number;
  errorCount: number;
  hostCount: number;
  serviceCount: number;
};

export function useDtRunMeta(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtRunMeta(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const meta = useMemo<DtRunMeta | undefined>(() => {
    if (!ready) return undefined;
    const r = q.data?.records?.[0];
    if (!r) return undefined;
    return {
      startTime: strOf(r["StartTime"]),
      endTime: strOf(r["EndTime"]),
      durationMs: numOf(r["DurationMs"]),
      activeUsers: numOf(r["ActiveUsers"]),
      requestCount: numOf(r["RequestCount"]),
      errorCount: numOf(r["ErrorCount"]),
      hostCount: numOf(r["HostCount"]),
      serviceCount: numOf(r["ServiceCount"]),
    };
  }, [q.data, ready]);
  return { meta, isLoading: q.isLoading, error: q.error };
}

export function useDtScripts(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtScripts(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: FILTER_REFRESH_MS,
  });
  const scripts = useMemo(
    () => (ready ? (q.data?.records ?? []).map((r) => strOf(r["name"])).filter(Boolean) : []),
    [q.data, ready],
  );
  return { scripts, isLoading: q.isLoading, error: q.error };
}

export function useDtSteps(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtSteps(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: FILTER_REFRESH_MS,
  });
  const steps = useMemo(
    () => (ready ? (q.data?.records ?? []).map((r) => strOf(r["name"])).filter(Boolean) : []),
    [q.data, ready],
  );
  return { steps, isLoading: q.isLoading, error: q.error };
}

export function useDtHosts(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtHosts(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: FILTER_REFRESH_MS,
  });
  const hosts = useMemo(
    () => (ready ? (q.data?.records ?? []).map((r) => strOf(r["id"])).filter(Boolean) : []),
    [q.data, ready],
  );
  return { hosts, isLoading: q.isLoading, error: q.error };
}

export function useDtProcessGroups(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtProcessGroups(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: FILTER_REFRESH_MS,
  });
  const pgs = useMemo(
    () => (ready ? (q.data?.records ?? []).map((r) => strOf(r["id"])).filter(Boolean) : []),
    [q.data, ready],
  );
  return { processGroups: pgs, isLoading: q.isLoading, error: q.error };
}

export type DtKpis = {
  activeUsers: number;
  requestCount: number;
  successRequests: number;
  errorRequests: number;
  avgResponseMs: number;
  p95ResponseMs: number;
  successRatePct: number;
  errorRatePct: number;
};

export function useDtKpis(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtKpis(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const kpis = useMemo<DtKpis | undefined>(() => {
    if (!ready) return undefined;
    const r = q.data?.records?.[0];
    if (!r) return undefined;
    return {
      activeUsers: numOf(r["ActiveUsers"]),
      requestCount: numOf(r["RequestCount"]),
      successRequests: numOf(r["SuccessRequests"]),
      errorRequests: numOf(r["ErrorRequests"]),
      avgResponseMs: numOf(r["AvgResponseNs"]) / 1_000_000,
      p95ResponseMs: numOf(r["P95ResponseNs"]) / 1_000_000,
      successRatePct: numOf(r["SuccessRatePct"]),
      errorRatePct: numOf(r["ErrorRatePct"]),
    };
  }, [q.data, ready]);
  return { kpis, isLoading: q.isLoading, error: q.error };
}

export function useDtSeries(sel: DtSelection, bucket = "1m") {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtSeries(sel, bucket) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: SERIES_REFRESH_MS,
  });
  const buckets: TimeBucket[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      timestamp: pickTimestamp(r),
      throughput: numOf(r["Throughput"]),
      avgResponseMs: numOf(r["AvgResponseNs"]) / 1_000_000,
      errorCount: numOf(r["ErrorCount"]),
      activeUsers: numOf(r["ActiveUsers"]),
    }));
  }, [q.data, ready]);
  return { buckets, isLoading: q.isLoading, error: q.error };
}

export type StepRow = {
  step: string;
  avgResponseMs: number;
  throughput: number;
  successRequests: number;
  errorRequests: number;
  cpuMs: number;
  cpuSelfMs: number;
};

export function useDtPerStep(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtPerStep(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const rows: StepRow[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      step: strOf(r["step_name"]),
      avgResponseMs: numOf(r["AvgResponseNs"]) / 1_000_000,
      throughput: numOf(r["Throughput"]),
      successRequests: numOf(r["SuccessRequests"]),
      errorRequests: numOf(r["ErrorRequests"]),
      cpuMs: numOf(r["CpuNs"]) / 1_000_000,
      cpuSelfMs: numOf(r["CpuSelfNs"]) / 1_000_000,
    }));
  }, [q.data, ready]);
  return { rows, isLoading: q.isLoading, error: q.error };
}

export type ServiceRow = {
  service: string;
  namespace: string;
  avgResponseMs: number;
  throughput: number;
  errorRequests: number;
  cpuMs: number;
};

export function useDtTopServices(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtTopServices(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const rows: ServiceRow[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      service: strOf(r["service"]),
      namespace: strOf(r["namespace"]),
      avgResponseMs: numOf(r["AvgResponseNs"]) / 1_000_000,
      throughput: numOf(r["Throughput"]),
      errorRequests: numOf(r["ErrorRequests"]),
      cpuMs: numOf(r["CpuNs"]) / 1_000_000,
    }));
  }, [q.data, ready]);
  return { rows, isLoading: q.isLoading, error: q.error };
}

export type HostRow = {
  host: string;
  avgResponseMs: number;
  throughput: number;
  errorRequests: number;
  cpuMs: number;
};

export function useDtTopHosts(sel: DtSelection) {
  const tf = useTf();
  const ready = !!sel.testName;
  const q = useDql<Row>(withTimeframe(ready ? qDtTopHosts(sel) : Q_DT_TEST_NAMES, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const rows: HostRow[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      host: strOf(r["host"]),
      avgResponseMs: numOf(r["AvgResponseNs"]) / 1_000_000,
      throughput: numOf(r["Throughput"]),
      errorRequests: numOf(r["ErrorRequests"]),
      cpuMs: numOf(r["CpuNs"]) / 1_000_000,
    }));
  }, [q.data, ready]);
  return { rows, isLoading: q.isLoading, error: q.error };
}

/* timeseries() result shape:
 *   { timeframe: { start, end }, interval: <ns string>, v: number[], name?, dt.entity.host? }
 * We flatten each record into a labeled series of {timestamp, value}.
 */
export type MetricSeries = {
  id: string;
  label: string;
  data: { timestamp: Date; value: number }[];
};

function recordToSeries(r: Row, valueField = "v"): MetricSeries | null {
  const values = r[valueField];
  if (!Array.isArray(values)) return null;
  const tf = r["timeframe"] as { start?: string; end?: string } | undefined;
  if (!tf?.start) return null;
  const intervalRaw = r["interval"];
  let intervalMs = 60_000;
  if (typeof intervalRaw === "number") intervalMs = intervalRaw / 1_000_000;
  else if (typeof intervalRaw === "string") {
    const n = Number(intervalRaw);
    if (Number.isFinite(n)) intervalMs = n / 1_000_000;
  }
  const start = new Date(tf.start).getTime();
  const id =
    strOf(r["dt.entity.host"]) ||
    strOf(r["dt.entity.process_group"]) ||
    strOf(r["name"]) ||
    `series-${start}`;
  const label = strOf(r["name"]) || id;
  return {
    id,
    label,
    data: values.map((v, i) => ({
      timestamp: new Date(start + i * intervalMs),
      value: typeof v === "number" ? v : Number(v) || 0,
    })),
  };
}

export function useHostMetric(metric: string, hostFilter?: string) {
  const tf = useTf();
  const q = useDql<Row>(withTimeframe(qHostMetric(metric, hostFilter), tf), {
    refetchInterval: SERIES_REFRESH_MS,
  });
  const series: MetricSeries[] = useMemo(() => {
    return (q.data?.records ?? [])
      .map((r) => recordToSeries(r))
      .filter((s): s is MetricSeries => s != null);
  }, [q.data]);
  return { series, isLoading: q.isLoading, error: q.error };
}

export function useProcessMetric(metric: string, pgFilter?: string) {
  const tf = useTf();
  const q = useDql<Row>(withTimeframe(qProcessMetric(metric, pgFilter), tf), {
    refetchInterval: SERIES_REFRESH_MS,
  });
  const series: MetricSeries[] = useMemo(() => {
    return (q.data?.records ?? [])
      .map((r) => recordToSeries(r))
      .filter((s): s is MetricSeries => s != null);
  }, [q.data]);
  return { series, isLoading: q.isLoading, error: q.error };
}

/* ============================================================
 * JMeter POV hooks
 * ============================================================ */

export type LabelRow = {
  label: string;
  samples: number;
  successes: number;
  errors: number;
  errorPct: number;
  avgMs: number;
  minMs: number;
  maxMs: number;
  stdDevMs: number;
  throughputSec: number;
  recvKBSec: number;
  sentKBSec: number;
  avgBytes: number;
};

export function usePerLabel(sel: RunSelection) {
  const tf = useTf();
  const ready = !!sel.plan && !!sel.run;
  const q = useDql<Row>(withTimeframe(ready ? qPerLabel(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const rows: LabelRow[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      label: strOf(r["Label"]),
      samples: numOf(r["Samples"]),
      successes: numOf(r["Successes"]),
      errors: numOf(r["Errors"]),
      errorPct: numOf(r["ErrorPct"]),
      avgMs: numOf(r["AvgMs"]),
      minMs: numOf(r["MinMs"]),
      maxMs: numOf(r["MaxMs"]),
      stdDevMs: numOf(r["StdDevMs"]),
      throughputSec: numOf(r["ThroughputSec"]),
      recvKBSec: numOf(r["RecvKBSec"]),
      sentKBSec: numOf(r["SentKBSec"]),
      avgBytes: numOf(r["AvgBytes"]),
    }));
  }, [q.data, ready]);
  return { rows, isLoading: q.isLoading, error: q.error };
}

export function useSummaryArea(sel: RunSelection, bucket = "1m") {
  const tf = useTf();
  const ready = !!sel.plan && !!sel.run;
  const q = useDql<Row>(withTimeframe(ready ? qSummaryAreaSeries(sel, bucket) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: SERIES_REFRESH_MS,
  });
  const buckets: TimeBucket[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      timestamp: pickTimestamp(r),
      throughput: numOf(r["Throughput"]),
      avgResponseMs: numOf(r["AvgResponseMs"]),
      errorCount: 0,
      activeUsers: numOf(r["ActiveUsers"]),
    }));
  }, [q.data, ready]);
  return { buckets, isLoading: q.isLoading, error: q.error };
}

export type PercentilesSummary = {
  p50: number;
  p90: number;
  p95: number;
  p99: number;
};

export function usePercentileSummary(sel: RunSelection) {
  const tf = useTf();
  const ready = !!sel.plan;
  const q = useDql<Row>(withTimeframe(ready ? qPercentileSummary(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const p = useMemo<PercentilesSummary | undefined>(() => {
    if (!ready) return undefined;
    const r = q.data?.records?.[0];
    if (!r) return undefined;
    return {
      p50: numOf(r["P50"]),
      p90: numOf(r["P90"]),
      p95: numOf(r["P95"]),
      p99: numOf(r["P99"]),
    };
  }, [q.data, ready]);
  return { p, isLoading: q.isLoading, error: q.error };
}

export type PercentilePoint = {
  timestamp: Date;
  p50: number;
  p90: number;
  p95: number;
  p99: number;
};

export function usePercentileSeries(sel: RunSelection, bucket = "30s") {
  const tf = useTf();
  const ready = !!sel.plan;
  const q = useDql<Row>(withTimeframe(ready ? qPercentileSeries(sel, bucket) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: SERIES_REFRESH_MS,
  });
  const points: PercentilePoint[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      timestamp: pickTimestamp(r),
      p50: numOf(r["P50"]),
      p90: numOf(r["P90"]),
      p95: numOf(r["P95"]),
      p99: numOf(r["P99"]),
    }));
  }, [q.data, ready]);
  return { points, isLoading: q.isLoading, error: q.error };
}

export type SlowStep = {
  step: string;
  script: string;
  samples: number;
  avgMs: number;
  p50: number;
  p95: number;
  p99: number;
  maxMs: number;
};

export function useSlowestSteps(sel: RunSelection) {
  const tf = useTf();
  const ready = !!sel.plan;
  const q = useDql<Row>(withTimeframe(ready ? qSlowestSteps(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const rows: SlowStep[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      step: strOf(r["step"]),
      script: strOf(r["script"]),
      samples: numOf(r["Samples"]),
      avgMs: numOf(r["AvgMs"]),
      p50: numOf(r["P50Ms"]),
      p95: numOf(r["P95Ms"]),
      p99: numOf(r["P99Ms"]),
      maxMs: numOf(r["MaxMs"]),
    }));
  }, [q.data, ready]);
  return { rows, isLoading: q.isLoading, error: q.error };
}

export type FailingStep = {
  step: string;
  script: string;
  total: number;
  failures: number;
  errorRatePct: number;
};

export function useTopFailingSteps(sel: RunSelection) {
  const tf = useTf();
  const ready = !!sel.plan;
  const q = useDql<Row>(withTimeframe(ready ? qTopFailingSteps(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const rows: FailingStep[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      step: strOf(r["step"]),
      script: strOf(r["script"]),
      total: numOf(r["Total"]),
      failures: numOf(r["Failures"]),
      errorRatePct: numOf(r["ErrorRatePct"]),
    }));
  }, [q.data, ready]);
  return { rows, isLoading: q.isLoading, error: q.error };
}

export type StatusSlice = {
  status: string;
  count: number;
};

export function useStatusDistribution(sel: RunSelection) {
  const tf = useTf();
  const ready = !!sel.plan;
  const q = useDql<Row>(withTimeframe(ready ? qHttpStatusDistribution(sel) : Q_TEST_PLANS, tf), {
    enabled: ready,
    refetchInterval: KPI_REFRESH_MS,
  });
  const slices: StatusSlice[] = useMemo(() => {
    if (!ready) return [];
    return (q.data?.records ?? []).map((r) => ({
      status: strOf(r["status"]),
      count: numOf(r["Count"]),
    }));
  }, [q.data, ready]);
  return { slices, isLoading: q.isLoading, error: q.error };
}
