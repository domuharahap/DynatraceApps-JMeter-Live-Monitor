import React, { useEffect, useMemo, useState } from "react";
import { getAppLink } from "@dynatrace-sdk/navigation";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex, Grid } from "@dynatrace/strato-components/layouts";
import { Heading } from "@dynatrace/strato-components/typography";
import "../monitor/animations.css";
import { AlertBanner } from "../monitor/AlertBanner";
import { FilterBar } from "../monitor/FilterBar";
import { useTimeframe } from "../monitor/TimeframeContext";
import { FlowDiagram } from "../monitor/FlowDiagram";
import { KpiTile } from "../monitor/KpiTile";
import { LiveTpsPanel } from "../monitor/LiveTpsPanel";
import { StatusPill } from "../monitor/StatusPill";
import { VolumePanel, type VolumeBucket } from "../monitor/VolumePanel";
import { useNowTicker } from "../monitor/hooks";
import type { FlowNode, KpiSpec } from "../monitor/types";
import {
  useRunMeta,
  useScripts,
  useSpansSeries,
  useSpansTier,
  useSteps,
  useSummaryKpis,
  useSummarySeries,
  useTestPlans,
  useTestRuns,
} from "../monitor/data";

const DASHBOARDS = [
  { id: "6e5d9631-b40e-499c-bfc5-66c40bf65ea9", label: "Test Run Overview" },
  { id: "d4a1ce52-7d11-4e11-ad2f-c9893729ac5c", label: "Sampler Detail" },
  { id: "4050cc1e-ee68-48ce-ae1d-438f9cf38c9c", label: "Error Diagnostics" },
];

const fmtRunLabel = (iso: string) => {
  if (!iso) return iso;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
};

export const Monitor = () => {
  const now = useNowTicker(1000);

  // --- Filters ---
  const [plan, setPlan] = useState<string>("");
  const [run, setRun] = useState<string>("");
  const [script, setScript] = useState<string>("");
  const [step, setStep] = useState<string>("");
  const { range, setRange } = useTimeframe();
  const [alertOpen, setAlertOpen] = useState(true);

  const { plans, isLoading: plansLoading } = useTestPlans();
  const { runs, isLoading: runsLoading } = useTestRuns(plan);
  const { scripts, isLoading: scriptsLoading } = useScripts({ plan, run });
  const { steps, isLoading: stepsLoading } = useSteps({ plan, run, script });

  // Auto-select latest plan and most recent run.
  useEffect(() => {
    if (!plan && plans.length > 0) setPlan(plans[0]);
  }, [plan, plans]);
  useEffect(() => {
    if (plan && runs.length > 0 && !runs.find((r) => r.startTime === run)) {
      setRun(runs[0].startTime);
    }
  }, [plan, runs, run]);
  // Reset downstream filters when upstream changes
  useEffect(() => {
    setScript("");
    setStep("");
  }, [plan, run]);
  useEffect(() => {
    setStep("");
  }, [script]);

  const sel = useMemo(() => ({ plan, run, script, step }), [plan, run, script, step]);

  // --- Data ---
  const { kpis: summary } = useSummaryKpis(sel);
  const { meta } = useRunMeta(sel);
  const { tier } = useSpansTier(sel);
  const { buckets: spansBuckets, error: spansErr } = useSpansSeries(sel, "1m");
  const { buckets: summaryBuckets, error: summaryErr } = useSummarySeries(sel, "1m");
  const seriesErr = spansErr ?? summaryErr;
  const buckets = spansBuckets.length > 0 ? spansBuckets : summaryBuckets;

  // --- Derived KPIs / sparklines ---
  const sparkThroughput = useMemo(
    () => buckets.map((b) => ({ timestamp: b.timestamp, value: b.throughput })),
    [buckets],
  );
  const sparkAvgResp = useMemo(
    () => buckets.map((b) => ({ timestamp: b.timestamp, value: b.avgResponseMs })),
    [buckets],
  );
  const sparkErrors = useMemo(
    () => buckets.map((b) => ({ timestamp: b.timestamp, value: b.errorCount })),
    [buckets],
  );
  const sparkUsers = useMemo(
    () => buckets.map((b) => ({ timestamp: b.timestamp, value: b.activeUsers })),
    [buckets],
  );

  const overallStatus: "ok" | "degraded" | "down" =
    summary == null
      ? "ok"
      : summary.successRatePct < 95
      ? "down"
      : summary.successRatePct < 99
      ? "degraded"
      : "ok";

  const hasSelection = !!plan && !!run;

  // --- Running vs Done detection ---
  // Heuristic: if meta.endTime is within the last RUNNING_WINDOW_MS, treat as Running.
  // Otherwise it's a completed historical run.
  const RUNNING_WINDOW_MS = 90_000;
  const runState = useMemo<{
    label: "RUNNING" | "DONE" | "—";
    detail: string;
    isRunning: boolean;
  }>(() => {
    if (!meta || !meta.endTime) return { label: "—", detail: "no run selected", isRunning: false };
    const endMs = new Date(meta.endTime).getTime();
    if (Number.isNaN(endMs)) return { label: "—", detail: "invalid end time", isRunning: false };
    const ageMs = now.getTime() - endMs;
    if (ageMs < RUNNING_WINDOW_MS) {
      const elapsedSec = Math.floor((now.getTime() - new Date(meta.startTime).getTime()) / 1000);
      return {
        label: "RUNNING",
        detail: `${Math.floor(elapsedSec / 60)}m ${elapsedSec % 60}s elapsed`,
        isRunning: true,
      };
    }
    const mins = Math.floor(ageMs / 60_000);
    return {
      label: "DONE",
      detail: mins < 1 ? "ended just now" : mins < 60 ? `ended ${mins}m ago` : `ended ${Math.floor(mins / 60)}h ago`,
      isRunning: false,
    };
  }, [meta, now]);

  // --- KPI specs ---
  const kpis: KpiSpec[] = useMemo(() => {
    const s = summary;
    return [
      {
        id: "rt",
        label: "Avg Response Time",
        value: s ? `${s.avgResponseMs.toFixed(0)} ms` : "—",
        accent: "#1496ff",
        series: sparkAvgResp,
        status: s ? (s.avgResponseMs > 3000 ? "down" : s.avgResponseMs > 1000 ? "degraded" : "ok") : "ok",
      },
      {
        id: "tx",
        label: "Total Samples",
        value: s ? Math.round(s.totalSamples).toLocaleString() : "—",
        accent: "#36c46a",
        series: sparkThroughput,
      },
      {
        id: "sla",
        label: "SLA Compliance",
        value: s ? `${s.successRatePct.toFixed(2)}%` : "—",
        accent: "#f4a300",
        series: sparkUsers,
        status: s ? (s.successRatePct < 95 ? "down" : s.successRatePct < 99 ? "degraded" : "ok") : "ok",
      },
      {
        id: "err",
        label: "Error Rate",
        value: s ? `${s.errorRatePct.toFixed(2)}%` : "—",
        accent: "#ef4747",
        series: sparkErrors,
        status: s ? (s.errorRatePct > 5 ? "down" : s.errorRatePct > 1 ? "degraded" : "ok") : "ok",
      },
      {
        id: "tps",
        label: "Throughput",
        value: s ? `${s.throughputPerSec.toFixed(1)} /s` : "—",
        accent: "#7c5cff",
        series: sparkThroughput,
      },
    ];
  }, [summary, sparkAvgResp, sparkThroughput, sparkUsers, sparkErrors]);

  // --- Flow nodes ---
  const flowNodes: FlowNode[] = useMemo(() => {
    const ms = (n: number) => `${Math.round(n).toLocaleString()} ms`;
    return [
      {
        id: "client",
        label: "JMeter Client",
        sublabel: "Load Generator",
        status: "ok",
        metrics: [
          { label: "VUs", value: meta ? `${meta.vu}` : "—" },
          { label: "Ramp", value: meta ? `${meta.rampSec}s` : "—" },
          { label: "Loops", value: meta ? `${meta.loops}` : "—" },
          { label: "Samples", value: meta ? meta.totalSamples.toLocaleString() : "—" },
        ],
      },
      {
        id: "gateway",
        label: "Gateway",
        sublabel: "JMeter Summary",
        status: overallStatus,
        metrics: [
          { label: "Avg", value: summary ? ms(summary.avgResponseMs) : "—" },
          { label: "Max", value: summary ? ms(summary.maxResponseMs) : "—" },
          { label: "Errors", value: summary ? Math.round(summary.errors).toLocaleString() : "—", tone: summary && summary.errors > 0 ? "critical" : "success" },
          { label: "Success", value: summary ? `${summary.successRatePct.toFixed(1)}%` : "—", tone: summary && summary.successRatePct >= 99 ? "success" : "warning" },
        ],
        hint: "JMeter test summary (bizevents)",
      },
      {
        id: "app",
        label: "App Tier",
        sublabel: "OneAgent Spans",
        status: tier == null ? "ok" : tier.errorCount > 0 ? (tier.errorCount > tier.requestCount * 0.05 ? "down" : "degraded") : "ok",
        metrics: [
          { label: "Avg", value: tier ? ms(tier.avgResponseMs) : "—" },
          { label: "P95", value: tier ? ms(tier.p95ResponseMs) : "—" },
          { label: "Requests", value: tier ? tier.requestCount.toLocaleString() : "—" },
          { label: "5xx/4xx", value: tier ? tier.errorCount.toLocaleString() : "—", tone: tier && tier.errorCount > 0 ? "critical" : "success" },
        ],
        hint: "spans · request_attribute.Load.*",
      },
      {
        id: "db",
        label: "DB / Backend",
        sublabel: "OneAgent DB metrics",
        status: "ok",
        metrics: [
          { label: "DB Time", value: tier ? ms(tier.dbTimeMs) : "—" },
          { label: "Avg Rows", value: tier ? tier.dbRows.toFixed(1) : "—" },
          { label: "CPU", value: tier ? ms(tier.cpuMs) : "—" },
          { label: "CPU Self", value: tier ? ms(tier.cpuSelfMs) : "—" },
        ],
      },
    ];
  }, [meta, summary, tier, overallStatus]);

  // --- Volume panel buckets ---
  const volumeBuckets: VolumeBucket[] = useMemo(
    () =>
      buckets.map((b, i) => ({
        label: b.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) || `b${i}`,
        pass: Math.max(0, Math.round(b.throughput - b.errorCount)),
        fail: Math.max(0, Math.round(b.errorCount)),
      })),
    [buckets],
  );

  const liveSeriesEmpty = buckets.length === 0;

  return (
    <Flex flexDirection="column" gap={16} padding={20}>
      {/* Title row */}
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
              background: "linear-gradient(135deg,#00b8a9,#7c5cff)",
              display: "grid",
              placeItems: "center",
              color: "#fff",
              fontWeight: 800,
              fontSize: 12,
              letterSpacing: 0.5,
            }}
          >
            LM
          </div>
          <Flex flexDirection="column">
            <Heading level={3} style={{ margin: 0 }}>
              JMeter Live Monitor
            </Heading>
            <span style={{ fontSize: 12, opacity: 0.65 }}>
              {hasSelection
                ? `Plan: ${plan} · Run: ${fmtRunLabel(run)}${script ? ` · Script: ${script}` : ""}${step ? ` · Step: ${step}` : ""}`
                : "Select a Test Plan and Run to begin"}
            </span>
          </Flex>
          <Flex gap={6} style={{ marginLeft: 12 }} alignItems="center">
            <StatusPill
              status={overallStatus}
              pulse={runState.isRunning}
              label={
                overallStatus === "down"
                  ? "Run Failing"
                  : overallStatus === "degraded"
                  ? "Run Degraded"
                  : "Run Healthy"
              }
            />
            {hasSelection && (
              <Flex
                alignItems="center"
                gap={6}
                style={{
                  padding: "4px 10px",
                  borderRadius: 999,
                  background: runState.isRunning
                    ? "rgba(54,196,106,0.14)"
                    : "rgba(125,125,140,0.14)",
                  border: `1px solid ${runState.isRunning ? "rgba(54,196,106,0.5)" : "rgba(125,125,140,0.4)"}`,
                  color: runState.isRunning ? "#36c46a" : "#7a8694",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: 0.4,
                  textTransform: "uppercase",
                }}
              >
                {runState.isRunning && (
                  <span className="bam-live-dot" style={{ background: "#36c46a" }} />
                )}
                {runState.label}
                <span style={{ opacity: 0.7, fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>
                  · {runState.detail}
                </span>
              </Flex>
            )}
            {tier && tier.errorCount > 0 && <StatusPill status="down" label={`${tier.errorCount} Backend Errors`} />}
          </Flex>
        </Flex>

        <Flex alignItems="center" gap={12}>
          <span style={{ fontSize: 11, opacity: 0.6 }}>
            Last updated:&nbsp;
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>
              {now.toLocaleTimeString()}
            </span>
          </span>
        </Flex>
      </Flex>

      {/* Filter bar */}
      <FilterBar
        filters={[
          {
            key: "plan",
            label: "Test Plan",
            value: plan,
            placeholder: "Select a plan",
            isLoading: plansLoading,
            options: plans.map((p) => ({ value: p, label: p })),
          },
          {
            key: "run",
            label: "Test Run",
            value: run,
            placeholder: "Select a run",
            isLoading: runsLoading,
            disabled: !plan,
            options: runs.map((r) => ({
              value: r.startTime,
              label: `${fmtRunLabel(r.startTime)} · ${r.vu} VU · ${r.samples.toLocaleString()} samples`,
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

      {/* Empty / alert states */}
      {!plansLoading && plans.length === 0 && (
        <AlertBanner
          title="No JMeter test summaries found —"
          detail="The app cannot find any bizevents with event.type == com.jmeter.test.summary. Verify the JMeter Backend Listener is sending events to this tenant."
        />
      )}
      {alertOpen && overallStatus !== "ok" && hasSelection && (
        <AlertBanner
          title={overallStatus === "down" ? "Run Failing —" : "Run Degraded —"}
          detail={`Success rate ${summary?.successRatePct.toFixed(2)}% for the selected run/script/step. Live data refreshes every 5s.`}
          onClose={() => setAlertOpen(false)}
        />
      )}

      {/* KPI row */}
      <Grid gridTemplateColumns="repeat(auto-fit, minmax(220px, 1fr))" gap={12}>
        {kpis.map((k) => (
          <KpiTile key={k.id} spec={k} />
        ))}
      </Grid>

      {/* Flow */}
      <FlowDiagram
        title="Transaction Flow — JMeter Client → Backend"
        groupLabel="Observed Path"
        animated={runState.isRunning}
        nodes={flowNodes}
        edges={[
          { from: "client", to: "gateway", label: "HTTP" },
          { from: "gateway", to: "app", label: "Spans" },
          { from: "app", to: "db", label: "DB" },
        ]}
      />

      {/* Live + Volume row */}
      <Grid gridTemplateColumns="repeat(auto-fit, minmax(420px, 1fr))" gap={12}>
        <LiveTpsPanel
          title={spansBuckets.length > 0 ? "TPS Monitor — OneAgent spans" : "TPS Monitor — JMeter summary"}
          subtitle={spansBuckets.length > 0 ? "Live spans by 1-min bin" : "Per-step summary by 1-min bin"}
          liveBadge={liveSeriesEmpty ? "Waiting for data" : "Live · 5s refresh"}
          error={seriesErr ?? null}
          stats={[
            {
              label: "Current TPS",
              value: buckets.length ? `${(buckets[buckets.length - 1].throughput).toFixed(0)}` : "—",
            },
            { label: "Avg", value: buckets.length ? `${avg(buckets.map((b) => b.throughput)).toFixed(0)}` : "—" },
            { label: "Peak", value: buckets.length ? `${peak(buckets.map((b) => b.throughput)).toFixed(0)}` : "—" },
            { label: "Active VUs", value: buckets.length ? `${peak(buckets.map((b) => b.activeUsers)).toFixed(0)}` : "—" },
          ]}
          series={[
            {
              id: "throughput",
              label: "Throughput",
              color: "#7c5cff",
              data: buckets.map((b) => ({ timestamp: b.timestamp, value: b.throughput })),
            },
            {
              id: "users",
              label: "Active Users",
              color: "#36c46a",
              data: buckets.map((b) => ({ timestamp: b.timestamp, value: b.activeUsers })),
            },
            {
              id: "errors",
              label: "Errors",
              color: "#ef4747",
              data: buckets.map((b) => ({ timestamp: b.timestamp, value: b.errorCount })),
            },
          ]}
        />
        <VolumePanel
          title="Pass / Fail by 1-min bucket"
          slaPercent={summary ? Math.round(summary.successRatePct) : undefined}
          stats={[
            { label: "Total", value: summary ? Math.round(summary.totalSamples).toLocaleString() : "—" },
            { label: "Errors", value: summary ? Math.round(summary.errors).toLocaleString() : "—", tone: "critical" },
            { label: "Max RT", value: summary ? `${summary.maxResponseMs.toFixed(0)} ms` : "—" },
          ]}
          buckets={volumeBuckets.length > 0 ? volumeBuckets : [{ label: "—", pass: 0, fail: 0 }]}
        />
      </Grid>

      {/* Dashboard quick links */}
      <Flex
        flexDirection="column"
        gap={12}
        style={{
          padding: 16,
          background: Colors.Background.Surface.Default,
          border: `1px solid ${Colors.Border.Neutral.Default}`,
          borderRadius: 8,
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
          Linked Dashboards
        </div>
        <Flex gap={12} flexWrap="wrap">
          {DASHBOARDS.map((d) => (
            <a
              key={d.id}
              href={`${getAppLink("dynatrace.dashboards")}/${d.id}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                border: `1px solid ${Colors.Border.Neutral.Default}`,
                background: "rgba(0,184,169,0.06)",
                color: "inherit",
                textDecoration: "none",
                display: "flex",
                flexDirection: "column",
                minWidth: 220,
              }}
            >
              <span style={{ fontWeight: 700 }}>{d.label}</span>
              <span style={{ fontSize: 10, opacity: 0.6, fontFamily: "monospace" }}>
                {d.id}
              </span>
            </a>
          ))}
        </Flex>
      </Flex>
    </Flex>
  );
};

function avg(s: number[]) {
  return s.reduce((acc, n) => acc + n, 0) / Math.max(1, s.length);
}
function peak(s: number[]) {
  return Math.max(0, ...s);
}
