import React, { useEffect, useMemo, useState } from "react";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex, Grid } from "@dynatrace/strato-components/layouts";
import { Heading } from "@dynatrace/strato-components/typography";
import "../monitor/animations.css";
import { AlertBanner } from "../monitor/AlertBanner";
import { DonutPanel, type DonutSlice } from "../monitor/DonutPanel";
import { FilterBar } from "../monitor/FilterBar";
import { useTimeframe } from "../monitor/TimeframeContext";
import { InfoStrip, type InfoItem } from "../monitor/InfoStrip";
import { KpiTile } from "../monitor/KpiTile";
import { LiveTpsPanel } from "../monitor/LiveTpsPanel";
import { MultiLinePanel } from "../monitor/MultiLinePanel";
import { PerfTable, type Column } from "../monitor/PerfTable";
import { RankingPanel, type RankItem } from "../monitor/RankingPanel";
import { StatusPill } from "../monitor/StatusPill";
import { useNowTicker } from "../monitor/hooks";
import {
  usePerLabel,
  usePercentileSeries,
  usePercentileSummary,
  useRunMeta,
  useScripts,
  useSlowestSteps,
  useStatusDistribution,
  useSteps,
  useSpansSeries,
  useSummaryArea,
  useSummaryKpis,
  useTestPlans,
  useTestRuns,
  useTopFailingSteps,
  type LabelRow,
} from "../monitor/data";
import type { KpiSpec } from "../monitor/types";

const ms = (n: number) => `${Math.round(n).toLocaleString()} ms`;
const fmtRunLabel = (iso: string) => {
  if (!iso) return iso;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
};

const statusColor = (status: string): string => {
  const code = Number(status);
  if (!Number.isFinite(code)) return "#7a8694";
  if (code < 200) return "#1496ff";
  if (code < 300) return "#36c46a";
  if (code < 400) return "#1496ff";
  if (code < 500) return "#f4a300";
  return "#ef4747";
};

export const JmeterView = () => {
  const now = useNowTicker(1000);

  const [plan, setPlan] = useState("");
  const [run, setRun] = useState("");
  const [script, setScript] = useState("");
  const [step, setStep] = useState("");
  const { range, setRange } = useTimeframe();

  const { plans, isLoading: plansLoading } = useTestPlans();
  const { runs, isLoading: runsLoading } = useTestRuns(plan);
  const sel = useMemo(() => ({ plan, run, script, step }), [plan, run, script, step]);
  const { scripts, isLoading: scriptsLoading } = useScripts(sel);
  const { steps, isLoading: stepsLoading } = useSteps(sel);

  useEffect(() => {
    if (!plan && plans.length > 0) setPlan(plans[0]);
  }, [plan, plans]);
  useEffect(() => {
    if (plan && runs.length > 0 && !runs.find((r) => r.startTime === run)) {
      setRun(runs[0].startTime);
    }
  }, [plan, runs, run]);
  useEffect(() => {
    setScript("");
    setStep("");
  }, [plan, run]);
  useEffect(() => {
    setStep("");
  }, [script]);

  const { kpis: summary } = useSummaryKpis(sel);
  const { meta } = useRunMeta(sel);
  const { p } = usePercentileSummary(sel);
  const { buckets: summaryBuckets, error: summaryErr } = useSummaryArea(sel, "1m");
  const { buckets: spansBuckets, error: spansErr } = useSpansSeries(sel, "1m");
  const buckets = spansBuckets.length > 0 ? spansBuckets : summaryBuckets;
  const seriesSource: "spans" | "summary" | "none" =
    spansBuckets.length > 0 ? "spans" : summaryBuckets.length > 0 ? "summary" : "none";
  const seriesError = spansErr ?? summaryErr;
  const { points: percentilePoints, error: pctErr } = usePercentileSeries(sel, "30s");
  const { rows: labels } = usePerLabel(sel);
  const { rows: slowest } = useSlowestSteps(sel);
  const { rows: failing } = useTopFailingSteps(sel);
  const { slices: statusSlices } = useStatusDistribution(sel);

  const hasSelection = !!plan && !!run;
  const overallStatus: "ok" | "degraded" | "down" =
    summary == null
      ? "ok"
      : summary.successRatePct < 95
      ? "down"
      : summary.successRatePct < 99
      ? "degraded"
      : "ok";

  const sparkThroughput = useMemo(
    () => buckets.map((b) => ({ timestamp: b.timestamp, value: b.throughput })),
    [buckets],
  );
  const sparkAvgResp = useMemo(
    () => buckets.map((b) => ({ timestamp: b.timestamp, value: b.avgResponseMs })),
    [buckets],
  );
  const sparkUsers = useMemo(
    () => buckets.map((b) => ({ timestamp: b.timestamp, value: b.activeUsers })),
    [buckets],
  );

  const kpiSpecs: KpiSpec[] = useMemo(() => {
    const s = summary;
    return [
      {
        id: "totalReq",
        label: "Total Requests",
        value: s ? Math.round(s.totalSamples).toLocaleString() : "—",
        accent: "#1496ff",
        series: sparkThroughput,
      },
      {
        id: "avg",
        label: "Avg Response",
        value: s ? ms(s.avgResponseMs) : "—",
        accent: "#7c5cff",
        series: sparkAvgResp,
        status: s ? (s.avgResponseMs > 2000 ? "down" : s.avgResponseMs > 500 ? "degraded" : "ok") : "ok",
      },
      {
        id: "p95",
        label: "P95 (spans)",
        value: p ? ms(p.p95) : "—",
        accent: "#f4a300",
        series: sparkAvgResp,
        status: p ? (p.p95 > 3000 ? "down" : p.p95 > 1000 ? "degraded" : "ok") : "ok",
      },
      {
        id: "p99",
        label: "P99 (spans)",
        value: p ? ms(p.p99) : "—",
        accent: "#ef4747",
        series: sparkAvgResp,
        status: p ? (p.p99 > 5000 ? "down" : p.p99 > 2000 ? "degraded" : "ok") : "ok",
      },
      {
        id: "sr",
        label: "Success Rate",
        value: s ? `${s.successRatePct.toFixed(2)}%` : "—",
        accent: "#36c46a",
        series: sparkUsers,
        status: s ? (s.successRatePct < 95 ? "down" : s.successRatePct < 99 ? "degraded" : "ok") : "ok",
      },
      {
        id: "er",
        label: "Error Rate",
        value: s ? `${s.errorRatePct.toFixed(2)}%` : "—",
        accent: "#ef4747",
        series: sparkUsers,
        status: s ? (s.errorRatePct > 5 ? "down" : s.errorRatePct > 1 ? "degraded" : "ok") : "ok",
      },
    ];
  }, [summary, p, sparkThroughput, sparkAvgResp, sparkUsers]);

  // Test metadata strip
  const testInfo: InfoItem[] = useMemo(() => {
    if (!meta) {
      return [
        { label: "Test Case", value: plan || "—" },
        { label: "Start", value: "—" },
        { label: "End", value: "—" },
        { label: "Duration", value: "—" },
        { label: "Users", value: "—" },
        { label: "Ramp", value: "—" },
        { label: "Loops", value: "—" },
        { label: "Samples", value: "—" },
      ];
    }
    const start = meta.startTime ? new Date(meta.startTime) : null;
    const end = meta.endTime ? new Date(meta.endTime) : null;
    const fmtDate = (d: Date | null) => (d && !Number.isNaN(d.getTime()) ? d.toLocaleString() : "—");
    return [
      { label: "Test Case", value: plan || "—", tone: "info" },
      { label: "Start", value: fmtDate(start) },
      { label: "End", value: fmtDate(end) },
      { label: "Duration", value: `${(meta.durationMs / 1000).toFixed(0)} s` },
      { label: "Users", value: meta.vu.toLocaleString() },
      { label: "Ramp", value: `${meta.rampSec} s` },
      { label: "Loops", value: meta.loops.toLocaleString() },
      { label: "Samples", value: meta.totalSamples.toLocaleString() },
    ];
  }, [meta, plan]);

  const labelColumns: Column<LabelRow>[] = useMemo(
    () => [
      { key: "label", header: "Label", accessor: (r) => r.label },
      { key: "samples", header: "Samples", align: "right", accessor: (r) => r.samples.toLocaleString() },
      {
        key: "successes",
        header: "Successes",
        align: "right",
        accessor: (r) => r.successes.toLocaleString(),
        tone: () => "success",
      },
      {
        key: "errors",
        header: "Errors",
        align: "right",
        accessor: (r) => r.errors.toLocaleString(),
        tone: (r) => (r.errors > 0 ? "critical" : "success"),
      },
      {
        key: "errorPct",
        header: "Error %",
        align: "right",
        accessor: (r) => `${r.errorPct.toFixed(2)}%`,
        tone: (r) => (r.errorPct > 5 ? "critical" : r.errorPct > 1 ? "warning" : undefined),
      },
      {
        key: "avg",
        header: "Avg",
        align: "right",
        accessor: (r) => `${r.avgMs.toFixed(0)} ms`,
        tone: (r) => (r.avgMs > 2000 ? "critical" : r.avgMs > 500 ? "warning" : undefined),
      },
      { key: "min", header: "Min", align: "right", accessor: (r) => `${r.minMs.toFixed(0)} ms` },
      { key: "max", header: "Max", align: "right", accessor: (r) => `${r.maxMs.toFixed(0)} ms` },
      { key: "std", header: "Std.Dev", align: "right", accessor: (r) => `${r.stdDevMs.toFixed(0)} ms` },
      {
        key: "tput",
        header: "Throughput/s",
        align: "right",
        accessor: (r) => r.throughputSec.toFixed(1),
      },
      {
        key: "recv",
        header: "Recv KB/s",
        align: "right",
        accessor: (r) => r.recvKBSec.toFixed(1),
      },
      {
        key: "sent",
        header: "Sent KB/s",
        align: "right",
        accessor: (r) => r.sentKBSec.toFixed(1),
      },
    ],
    [],
  );

  const slowestItems: RankItem[] = useMemo(
    () =>
      slowest.map((s) => ({
        id: `${s.script}/${s.step}`,
        label: s.step,
        sublabel: s.script,
        primary: s.p95,
        primaryFormatted: ms(s.p95),
        secondary: `avg ${ms(s.avgMs)} · max ${ms(s.maxMs)} · n=${s.samples}`,
      })),
    [slowest],
  );

  const failingItems: RankItem[] = useMemo(
    () =>
      failing.map((f) => ({
        id: `${f.script}/${f.step}`,
        label: f.step,
        sublabel: f.script,
        primary: f.failures,
        primaryFormatted: `${f.failures.toLocaleString()} fails`,
        secondary: `${f.errorRatePct.toFixed(2)}% of ${f.total.toLocaleString()}`,
        errorCount: f.failures,
      })),
    [failing],
  );

  const statusDonut: DonutSlice[] = useMemo(
    () =>
      statusSlices.map((s) => ({
        label: s.status,
        value: s.count,
        color: statusColor(s.status),
      })),
    [statusSlices],
  );

  const percentileSeries = useMemo(() => {
    return [
      { id: "P50", label: "P50", color: "#36c46a", data: percentilePoints.map((p) => ({ timestamp: p.timestamp, value: p.p50 })) },
      { id: "P90", label: "P90", color: "#1496ff", data: percentilePoints.map((p) => ({ timestamp: p.timestamp, value: p.p90 })) },
      { id: "P95", label: "P95", color: "#f4a300", data: percentilePoints.map((p) => ({ timestamp: p.timestamp, value: p.p95 })) },
      { id: "P99", label: "P99", color: "#ef4747", data: percentilePoints.map((p) => ({ timestamp: p.timestamp, value: p.p99 })) },
    ];
  }, [percentilePoints]);

  return (
    <Flex flexDirection="column" gap={16} padding={20}>
      {/* Header */}
      <Flex
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        gap={12}
        style={{
          padding: "12px 16px",
          background: Colors.Background.Surface.Default,
          border: `1px solid ${Colors.Border.Neutral.Default}`,
          borderRadius: 8,
        }}
      >
        <Flex alignItems="center" gap={12}>
          <div
            aria-hidden
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              background: "linear-gradient(135deg,#f4a300,#ef4747)",
              display: "grid",
              placeItems: "center",
              color: "#fff",
              fontWeight: 800,
              fontSize: 12,
              letterSpacing: 0.5,
            }}
          >
            JM
          </div>
          <Flex flexDirection="column">
            <Heading level={3} style={{ margin: 0 }}>
              JMeter Test Report
            </Heading>
            <span style={{ fontSize: 12, opacity: 0.65 }}>
              Summary KPIs from the test runner · percentile breakdown from spans
            </span>
          </Flex>
          <Flex gap={6} style={{ marginLeft: 12 }}>
            <StatusPill
              status={overallStatus}
              label={
                overallStatus === "down"
                  ? "Test Failing"
                  : overallStatus === "degraded"
                  ? "Test Degraded"
                  : "Test Passed"
              }
            />
            {summary && summary.errors > 0 && (
              <StatusPill status="down" label={`${Math.round(summary.errors)} errors`} />
            )}
          </Flex>
        </Flex>
        <span style={{ fontSize: 11, opacity: 0.6 }}>
          Last updated:&nbsp;
          <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>
            {now.toLocaleTimeString()}
          </span>
        </span>
      </Flex>

      {/* Filters */}
      <FilterBar
        filters={[
          {
            key: "plan",
            label: "Test Plan",
            value: plan,
            placeholder: "Select plan",
            isLoading: plansLoading,
            options: plans.map((p) => ({ value: p, label: p })),
          },
          {
            key: "run",
            label: "Test Run",
            value: run,
            placeholder: "Select run",
            isLoading: runsLoading,
            disabled: !plan,
            options: runs.map((r) => ({
              value: r.startTime,
              label: `${fmtRunLabel(r.startTime)} · ${r.vu} VU`,
            })),
          },
          {
            key: "script",
            label: "Script",
            value: script,
            placeholder: "All scripts",
            isLoading: scriptsLoading,
            disabled: !hasSelection,
            options: scripts.map((s) => ({ value: s, label: s })),
          },
          {
            key: "step",
            label: "Step",
            value: step,
            placeholder: "All steps",
            isLoading: stepsLoading,
            disabled: !hasSelection,
            options: steps.map((s) => ({ value: s, label: s })),
          },
        ]}
        onFilterChange={(k, v) => {
          if (k === "plan") setPlan(v);
          else if (k === "run") setRun(v);
          else if (k === "script") setScript(v);
          else if (k === "step") setStep(v);
        }}
        range={range}
        onRangeChange={setRange}
      />

      {!plansLoading && plans.length === 0 && (
        <AlertBanner
          title="No JMeter summaries found —"
          detail="Looking for bizevents where event.type == com.jmeter.test.summary. Verify the JMeter Backend Listener config."
        />
      )}

      {/* Test metadata */}
      <InfoStrip items={testInfo} />

      {/* KPI tiles */}
      <Grid gridTemplateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap={12}>
        {kpiSpecs.map((k) => (
          <KpiTile key={k.id} spec={k} />
        ))}
      </Grid>

      {/* Live area chart — prefers spans (true time-series), falls back to summary */}
      <LiveTpsPanel
        title="Throughput · Avg Response · Active Users"
        subtitle={
          seriesSource === "spans"
            ? "spans, 1-minute bins"
            : seriesSource === "summary"
            ? "summary fallback (spans empty for this run/timeframe)"
            : "no data for the current selection / timeframe"
        }
        liveBadge={buckets.length === 0 ? "Waiting for data" : "Live · 5s refresh"}
        error={seriesError ?? null}
        stats={[
          { label: "Throughput", value: buckets.length ? buckets.reduce((a, b) => a + b.throughput, 0).toLocaleString() : "—" },
          { label: "Active Users", value: meta ? meta.vu.toLocaleString() : "—" },
          { label: "Avg Resp", value: summary ? ms(summary.avgResponseMs) : "—" },
        ]}
        series={[
          {
            id: "throughput",
            label: "Throughput",
            color: "#7c5cff",
            data: buckets.map((b) => ({ timestamp: b.timestamp, value: b.throughput })),
          },
          {
            id: "avg",
            label: "Avg Response (ms)",
            color: "#f4a300",
            data: buckets.map((b) => ({ timestamp: b.timestamp, value: b.avgResponseMs })),
          },
          {
            id: "users",
            label: "Active Users",
            color: "#36c46a",
            data: buckets.map((b) => ({ timestamp: b.timestamp, value: b.activeUsers })),
          },
        ]}
      />

      {/* Percentile lines (spans-driven) */}
      <MultiLinePanel
        title="Response Time Percentiles"
        subtitle="From spans, 30-second bins · P50 / P90 / P95 / P99"
        series={percentileSeries}
        yFormatter={(v) => `${v.toFixed(0)} ms`}
        liveBadge={percentilePoints.length === 0 ? "Waiting for data" : "Live · 5s refresh"}
        fill={false}
        error={pctErr ?? null}
      />

      {/* Per-Label table */}
      <PerfTable
        title="Per-Label Stats (latest summary)"
        subtitle="One row per JMeter sampler from the most recent summary event"
        columns={labelColumns}
        rows={labels}
      />

      {/* Slowest + Failing + Status */}
      <Grid gridTemplateColumns="repeat(auto-fit, minmax(360px, 1fr))" gap={12}>
        <RankingPanel
          title="Top 10 Slowest Steps (P95)"
          subtitle="Sorted by P95 from spans"
          items={slowestItems}
          accent="#f4a300"
        />
        <RankingPanel
          title="Top Failing Steps"
          subtitle="Steps with the highest failure count"
          items={failingItems}
          accent="#ef4747"
          emptyHint="No failing steps for this selection"
        />
        <DonutPanel
          title="HTTP Status Code Distribution"
          subtitle="Spans grouped by response code"
          slices={statusDonut}
        />
      </Grid>
    </Flex>
  );
};
