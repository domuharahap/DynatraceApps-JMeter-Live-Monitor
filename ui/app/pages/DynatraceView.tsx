import React, { useEffect, useMemo, useState } from "react";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex, Grid } from "@dynatrace/strato-components/layouts";
import { Heading } from "@dynatrace/strato-components/typography";
import "../monitor/animations.css";
import { AlertBanner } from "../monitor/AlertBanner";
import { FilterBar } from "../monitor/FilterBar";
import { useTimeframe } from "../monitor/TimeframeContext";
import { InfoStrip, type InfoItem } from "../monitor/InfoStrip";
import { KpiTile } from "../monitor/KpiTile";
import { LiveTpsPanel } from "../monitor/LiveTpsPanel";
import { MultiLinePanel, type LineSeries } from "../monitor/MultiLinePanel";
import { PerfTable, type Column } from "../monitor/PerfTable";
import { RankingPanel, type RankItem } from "../monitor/RankingPanel";
import { StatusPill } from "../monitor/StatusPill";
import { useNowTicker } from "../monitor/hooks";
import {
  useDtHosts,
  useDtKpis,
  useDtPerStep,
  useDtProcessGroups,
  useDtRunIds,
  useDtRunMeta,
  useDtScripts,
  useDtSeries,
  useDtSteps,
  useDtTestNames,
  useDtTopHosts,
  useDtTopServices,
  useHostMetric,
  useProcessMetric,
  type StepRow,
} from "../monitor/data";
import type { KpiSpec } from "../monitor/types";

const ms = (n: number) => `${Math.round(n).toLocaleString()} ms`;

export const DynatraceView = () => {
  const now = useNowTicker(1000);

  const [testName, setTestName] = useState("");
  const [runId, setRunId] = useState("");
  const [script, setScript] = useState("");
  const [step, setStep] = useState("");
  const [host, setHost] = useState("");
  const [pg, setPg] = useState("");
  const { range, setRange } = useTimeframe();

  const { names, isLoading: namesLoading } = useDtTestNames();
  const sel = useMemo(
    () => ({ testName, runId, script, step, host, processGroup: pg }),
    [testName, runId, script, step, host, pg],
  );
  const { runs, isLoading: runsLoading } = useDtRunIds({ testName });
  const { meta: runMeta } = useDtRunMeta(sel);
  const { scripts, isLoading: scriptsLoading } = useDtScripts(sel);
  const { steps, isLoading: stepsLoading } = useDtSteps(sel);
  const { hosts, isLoading: hostsLoading } = useDtHosts(sel);
  const { processGroups, isLoading: pgLoading } = useDtProcessGroups(sel);

  useEffect(() => {
    if (!testName && names.length > 0) setTestName(names[0]);
  }, [testName, names]);
  useEffect(() => {
    if (testName && runs.length > 0 && !runs.find((r) => r.id === runId)) {
      setRunId(runs[0].id);
    }
  }, [testName, runs, runId]);
  useEffect(() => {
    setRunId("");
    setScript("");
    setStep("");
    setHost("");
    setPg("");
  }, [testName]);
  useEffect(() => {
    setStep("");
  }, [script]);

  const { kpis } = useDtKpis(sel);
  const { buckets, error: seriesErr } = useDtSeries(sel, "1m");
  const { rows: perStepRows } = useDtPerStep(sel);
  const { rows: topServices } = useDtTopServices(sel);
  const { rows: topHosts } = useDtTopHosts(sel);

  const { series: hostCpu, error: hostCpuErr } = useHostMetric("dt.host.cpu.usage", host || undefined);
  const { series: hostMem, error: hostMemErr } = useHostMetric("dt.host.memory.usage", host || undefined);
  const { series: pgCpu, error: pgCpuErr } = useProcessMetric("dt.process.cpu.usage", pg || undefined);
  const { series: pgMem, error: pgMemErr } = useProcessMetric("dt.process.memory.usage", pg || undefined);

  const overallStatus: "ok" | "degraded" | "down" =
    kpis == null
      ? "ok"
      : kpis.successRatePct < 95
      ? "down"
      : kpis.successRatePct < 99
      ? "degraded"
      : "ok";

  // KPI specs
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

  const kpiSpecs: KpiSpec[] = useMemo(() => {
    const k = kpis;
    return [
      {
        id: "active",
        label: "Active VUs",
        value: k ? k.activeUsers.toLocaleString() : "—",
        accent: "#36c46a",
        series: sparkUsers,
      },
      {
        id: "req",
        label: "Total Requests",
        value: k ? k.requestCount.toLocaleString() : "—",
        accent: "#1496ff",
        series: sparkThroughput,
      },
      {
        id: "rt",
        label: "Avg Response",
        value: k ? ms(k.avgResponseMs) : "—",
        accent: "#7c5cff",
        series: sparkAvgResp,
        status: k ? (k.avgResponseMs > 3000 ? "down" : k.avgResponseMs > 1000 ? "degraded" : "ok") : "ok",
      },
      {
        id: "p95",
        label: "P95 Response",
        value: k ? ms(k.p95ResponseMs) : "—",
        accent: "#f4a300",
        series: sparkAvgResp,
        status: k ? (k.p95ResponseMs > 3000 ? "down" : k.p95ResponseMs > 1500 ? "degraded" : "ok") : "ok",
      },
      {
        id: "sr",
        label: "Success Rate",
        value: k ? `${k.successRatePct.toFixed(2)}%` : "—",
        accent: "#36c46a",
        series: sparkThroughput,
        status: k ? (k.successRatePct < 95 ? "down" : k.successRatePct < 99 ? "degraded" : "ok") : "ok",
      },
      {
        id: "er",
        label: "Error Rate",
        value: k ? `${k.errorRatePct.toFixed(2)}%` : "—",
        accent: "#ef4747",
        series: sparkErrors,
        status: k ? (k.errorRatePct > 5 ? "down" : k.errorRatePct > 1 ? "degraded" : "ok") : "ok",
      },
    ];
  }, [kpis, sparkUsers, sparkThroughput, sparkAvgResp, sparkErrors]);

  // Test run metadata strip
  const dtRunInfo: InfoItem[] = useMemo(() => {
    const m = runMeta;
    const fmt = (iso: string) => {
      if (!iso) return "—";
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
    };
    return [
      {
        label: "Test Run",
        value: runId ? `${runId.slice(0, 12)}…` : "All runs",
        tone: "info",
        hint: runId ? runId : undefined,
      },
      { label: "Start", value: m ? fmt(m.startTime) : "—" },
      { label: "End", value: m ? fmt(m.endTime) : "—" },
      { label: "Duration", value: m ? `${(m.durationMs / 1000).toFixed(0)} s` : "—" },
      { label: "Active VUs", value: m ? m.activeUsers.toLocaleString() : "—" },
      { label: "Requests", value: m ? m.requestCount.toLocaleString() : "—" },
      {
        label: "Errors",
        value: m ? m.errorCount.toLocaleString() : "—",
        tone: m && m.errorCount > 0 ? "critical" : "success",
      },
      { label: "Hosts / Svcs", value: m ? `${m.hostCount} / ${m.serviceCount}` : "—" },
    ];
  }, [runMeta, runId]);

  // Ranking items
  const serviceItems: RankItem[] = useMemo(
    () =>
      topServices.map((r) => ({
        id: `${r.namespace}/${r.service}`,
        label: r.service,
        sublabel: r.namespace,
        primary: r.throughput,
        primaryFormatted: r.throughput.toLocaleString(),
        secondary: `${ms(r.avgResponseMs)} · ${ms(r.cpuMs)} cpu`,
        errorCount: r.errorRequests,
      })),
    [topServices],
  );
  const hostItems: RankItem[] = useMemo(
    () =>
      topHosts.map((r) => ({
        id: r.host,
        label: r.host,
        primary: r.throughput,
        primaryFormatted: r.throughput.toLocaleString(),
        secondary: `${ms(r.avgResponseMs)} · ${ms(r.cpuMs)} cpu`,
        errorCount: r.errorRequests,
      })),
    [topHosts],
  );

  // Per-step table columns
  const stepColumns: Column<StepRow>[] = useMemo(
    () => [
      { key: "step", header: "Step", accessor: (r) => r.step },
      {
        key: "throughput",
        header: "Throughput",
        align: "right",
        accessor: (r) => r.throughput.toLocaleString(),
      },
      {
        key: "avg",
        header: "Avg",
        align: "right",
        accessor: (r) => ms(r.avgResponseMs),
        tone: (r) => (r.avgResponseMs > 2000 ? "critical" : r.avgResponseMs > 1000 ? "warning" : undefined),
      },
      {
        key: "success",
        header: "Success",
        align: "right",
        accessor: (r) => r.successRequests.toLocaleString(),
        tone: () => "success",
      },
      {
        key: "errors",
        header: "Errors",
        align: "right",
        accessor: (r) => r.errorRequests.toLocaleString(),
        tone: (r) => (r.errorRequests > 0 ? "critical" : "success"),
      },
      {
        key: "cpu",
        header: "CPU Avg",
        align: "right",
        accessor: (r) => ms(r.cpuMs),
      },
      {
        key: "cpu_self",
        header: "CPU Self",
        align: "right",
        accessor: (r) => ms(r.cpuSelfMs),
      },
    ],
    [],
  );

  // Color palette for multi-host metric lines
  const palette = ["#1496ff", "#36c46a", "#f4a300", "#7c5cff", "#00b8a9", "#ef4747", "#8b6ecf", "#d56b1a"];
  const colorize = (series: LineSeries[]): LineSeries[] =>
    series.map((s, i) => ({ ...s, color: palette[i % palette.length] }));

  const hostCpuSeries: LineSeries[] = useMemo(
    () => colorize(hostCpu.map((s) => ({ id: s.id, label: s.label, color: "", data: s.data }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hostCpu],
  );
  const hostMemSeries: LineSeries[] = useMemo(
    () => colorize(hostMem.map((s) => ({ id: s.id, label: s.label, color: "", data: s.data }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hostMem],
  );
  const pgCpuSeries: LineSeries[] = useMemo(
    () => colorize(pgCpu.map((s) => ({ id: s.id, label: s.label, color: "", data: s.data }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pgCpu],
  );
  const pgMemSeries: LineSeries[] = useMemo(
    () => colorize(pgMem.map((s) => ({ id: s.id, label: s.label, color: "", data: s.data }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pgMem],
  );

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
              background: "linear-gradient(135deg,#1496ff,#7c5cff)",
              display: "grid",
              placeItems: "center",
              color: "#fff",
              fontWeight: 800,
              fontSize: 12,
              letterSpacing: 0.5,
            }}
          >
            DT
          </div>
          <Flex flexDirection="column">
            <Heading level={3} style={{ margin: 0 }}>
              Dynatrace Observability View
            </Heading>
            <span style={{ fontSize: 12, opacity: 0.65 }}>
              OneAgent spans · host & process metrics during the test
            </span>
          </Flex>
          <Flex gap={6} style={{ marginLeft: 12 }}>
            <StatusPill
              status={overallStatus}
              label={
                overallStatus === "down"
                  ? "Backend Failing"
                  : overallStatus === "degraded"
                  ? "Backend Degraded"
                  : "Backend Healthy"
              }
            />
            {kpis && kpis.errorRequests > 0 && (
              <StatusPill status="down" label={`${kpis.errorRequests} Errors`} />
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
            key: "testName",
            label: "Test Name",
            value: testName,
            placeholder: "Select test",
            isLoading: namesLoading,
            options: names.map((n) => ({ value: n, label: n })),
          },
          {
            key: "runId",
            label: "Test Run",
            value: runId,
            placeholder: "All runs",
            isLoading: runsLoading,
            disabled: !testName,
            options: runs.map((r) => ({
              value: r.id,
              label: r.firstSeen ? `${r.id.slice(0, 8)}… · ${new Date(r.firstSeen).toLocaleString()}` : r.id,
            })),
          },
          {
            key: "script",
            label: "Script",
            value: script,
            placeholder: "All scripts",
            isLoading: scriptsLoading,
            disabled: !testName,
            options: scripts.map((s) => ({ value: s, label: s })),
          },
          {
            key: "step",
            label: "Step",
            value: step,
            placeholder: "All steps",
            isLoading: stepsLoading,
            disabled: !testName,
            options: steps.map((s) => ({ value: s, label: s })),
          },
          {
            key: "host",
            label: "Host",
            value: host,
            placeholder: "All hosts",
            isLoading: hostsLoading,
            disabled: !testName,
            options: hosts.map((h) => ({ value: h, label: h })),
          },
          {
            key: "pg",
            label: "Process Group",
            value: pg,
            placeholder: "All process groups",
            isLoading: pgLoading,
            disabled: !testName,
            options: processGroups.map((p) => ({ value: p, label: p })),
          },
        ]}
        onFilterChange={(k, v) => {
          if (k === "testName") setTestName(v);
          else if (k === "runId") setRunId(v);
          else if (k === "script") setScript(v);
          else if (k === "step") setStep(v);
          else if (k === "host") setHost(v);
          else if (k === "pg") setPg(v);
        }}
        range={range}
        onRangeChange={setRange}
      />

      {!namesLoading && names.length === 0 && (
        <AlertBanner
          title="No spans tagged with load attributes —"
          detail="Spans must carry request_attribute.Load.Test.Name to appear here. Confirm the OneAgent request attribute rules are deployed."
        />
      )}

      {/* Run metadata strip */}
      <InfoStrip items={dtRunInfo} />

      {/* KPI tiles */}
      <Grid gridTemplateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap={12}>
        {kpiSpecs.map((k) => (
          <KpiTile key={k.id} spec={k} />
        ))}
      </Grid>

      {/* Live time series */}
      <LiveTpsPanel
        title="Throughput · Avg Response · Active Users"
        subtitle="spans, 1-minute bins"
        liveBadge={buckets.length === 0 ? "Waiting for data" : "Live · 5s refresh"}
        error={seriesErr ?? null}
        stats={[
          { label: "Current TPS", value: buckets.length ? `${buckets[buckets.length - 1].throughput.toFixed(0)}` : "—" },
          { label: "Avg Resp", value: kpis ? ms(kpis.avgResponseMs) : "—" },
          { label: "P95", value: kpis ? ms(kpis.p95ResponseMs) : "—" },
          { label: "Active VUs", value: kpis ? `${kpis.activeUsers}` : "—" },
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
          {
            id: "errors",
            label: "Errors",
            color: "#ef4747",
            data: buckets.map((b) => ({ timestamp: b.timestamp, value: b.errorCount })),
          },
        ]}
      />

      {/* Per-step table */}
      <PerfTable
        title="Per-Step Performance"
        subtitle="Average response, throughput, error counts, and CPU time per JMeter step"
        columns={stepColumns}
        rows={perStepRows}
      />

      {/* Top services / hosts */}
      <Grid gridTemplateColumns="repeat(auto-fit, minmax(360px, 1fr))" gap={12}>
        <RankingPanel
          title="Top Services (by throughput)"
          subtitle="k8s workloads handling the test load"
          items={serviceItems}
          accent="#1496ff"
        />
        <RankingPanel
          title="Top Hosts (by throughput)"
          subtitle="hosts processing the test load"
          items={hostItems}
          accent="#7c5cff"
        />
      </Grid>

      {/* Host metrics */}
      <Grid gridTemplateColumns="repeat(auto-fit, minmax(420px, 1fr))" gap={12}>
        <MultiLinePanel
          title="Host CPU Usage"
          subtitle={host ? "Selected host" : "All hosts in this test"}
          series={hostCpuSeries}
          yFormatter={(v) => `${v.toFixed(1)}%`}
          thresholdLine={{ value: 85, label: "85%", color: "#ef4747" }}
          fill
          liveBadge="Live · 5s"
          error={hostCpuErr ?? null}
        />
        <MultiLinePanel
          title="Host Memory Usage"
          subtitle={host ? "Selected host" : "All hosts in this test"}
          series={hostMemSeries}
          yFormatter={(v) => `${v.toFixed(1)}%`}
          thresholdLine={{ value: 85, label: "85%", color: "#ef4747" }}
          fill
          liveBadge="Live · 5s"
          error={hostMemErr ?? null}
        />
      </Grid>

      {/* Process group metrics */}
      <Grid gridTemplateColumns="repeat(auto-fit, minmax(420px, 1fr))" gap={12}>
        <MultiLinePanel
          title="Process CPU Usage"
          subtitle={pg ? "Selected process group" : "All process groups in this test"}
          series={pgCpuSeries}
          yFormatter={(v) => `${v.toFixed(1)}%`}
          thresholdLine={{ value: 85, label: "85%", color: "#ef4747" }}
          fill
          liveBadge="Live · 5s"
          error={pgCpuErr ?? null}
        />
        <MultiLinePanel
          title="Process Memory Usage"
          subtitle={pg ? "Selected process group" : "All process groups in this test"}
          series={pgMemSeries}
          yFormatter={(v) => `${v.toFixed(1)}%`}
          thresholdLine={{ value: 85, label: "85%", color: "#ef4747" }}
          fill
          liveBadge="Live · 5s"
          error={pgMemErr ?? null}
        />
      </Grid>
    </Flex>
  );
};
