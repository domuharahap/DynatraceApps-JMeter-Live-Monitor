export type RunSelection = {
  plan?: string;
  run?: string;
  script?: string;
  step?: string;
};

export type Timeframe = { start: string; end: string };

/**
 * Injects DQL inline timeframe (`from:..., to:...`) into a query string.
 * Supports both `fetch <source>` and `timeseries ...` forms.
 *
 * Examples:
 *   "fetch bizevents\n| filter ..."
 *      → "fetch bizevents, from:now() - 1h, to:now()\n| filter ..."
 *   "timeseries v = avg(x), interval:1m\n| filter ..."
 *      → "timeseries v = avg(x), interval:1m, from:now() - 1h, to:now()\n| filter ..."
 */
export function withTimeframe(query: string, tf?: Timeframe): string {
  if (!tf) return query;
  const clause = `, from:${tf.start}, to:${tf.end}`;
  if (/^\s*fetch\s+\w+/.test(query)) {
    return query.replace(/^(\s*fetch\s+\w+)/, `$1${clause}`);
  }
  if (/^\s*timeseries\s/.test(query)) {
    const firstLineBreak = query.search(/\n|\|/);
    if (firstLineBreak > 0) {
      return query.slice(0, firstLineBreak) + clause + query.slice(firstLineBreak);
    }
    return query + clause;
  }
  return query;
}

function quote(s: string): string {
  return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function listFilter(field: string, value?: string): string {
  if (!value) return "";
  return `| filter ${field} == ${quote(value)}`;
}

const SPANS_BASE = `fetch spans
| filter isNotNull(request_attribute.Load.Script.Name) and isNotNull(request_attribute.Load.Test.Name) and isNotNull(request_attribute.Test.Step.Name)
| fields script_name=request_attribute.Load.Script.Name,
         test_name=request_attribute.Load.Test.Name,
         step_name=request_attribute.Test.Step.Name,
         vu=request_attribute.Test.Virtual.User,
         duration,
         http.response.status_code,
         start_time,
         span.timing.cpu,
         span.timing.cpu_self,
         db.result.duration_sum,
         db.result.fetch_size`;

const SUMMARY_BASE = `fetch bizevents
| filter event.type == "com.jmeter.test.summary"`;

const SUMMARY_EXPAND_ROWS = `| parse summary.rows, """JSON_ARRAY{JSON{}}:label"""
| expand label
| filter label[label] != "TOTAL"`;

export const Q_TEST_PLANS = `${SUMMARY_BASE}
| fields name=test.plan.name
| dedup name
| sort name asc`;

export const qTestRuns = (plan: string) => `${SUMMARY_BASE}
${listFilter("test.plan.name", plan)}
| fields run_start = test.start.time,
         run_end = test.end.time,
         vu = thread.num.threads,
         ramp = thread.ramp.up.sec,
         loops = thread.loop.count,
         samples = thread.total.samples,
         duration_ms = test.duration.ms
| dedup run_start
| sort run_start desc
| limit 50`;

export const qScripts = (sel: RunSelection) => `${SUMMARY_BASE}
${listFilter("test.plan.name", sel.plan)}
${listFilter("test.start.time", sel.run)}
${SUMMARY_EXPAND_ROWS}
| fields name=test.script.name
| dedup name
| sort name asc`;

export const qSteps = (sel: RunSelection) => `${SUMMARY_BASE}
${listFilter("test.plan.name", sel.plan)}
${listFilter("test.start.time", sel.run)}
${listFilter("test.script.name", sel.script)}
${SUMMARY_EXPAND_ROWS}
| fields name=label[label]
| dedup name
| sort name asc`;

export const qSummaryKpis = (sel: RunSelection) => `${SUMMARY_BASE}
${listFilter("test.plan.name", sel.plan)}
${listFilter("test.start.time", sel.run)}
${listFilter("test.script.name", sel.script)}
${SUMMARY_EXPAND_ROWS}
${listFilter("label[label]", sel.step)}
| fieldsAdd samples = toDouble(label[samples]),
            err_pct = toDouble(label[error.percent]),
            avg_ms = toDouble(label[average.ms]),
            max_ms = toDouble(label[max.ms]),
            tput = toDouble(label[throughput.sec])
| fieldsAdd errors = samples * (err_pct / 100)
| summarize TotalSamples = sum(samples),
            AvgResponseMs = avg(avg_ms),
            MaxResponseMs = max(max_ms),
            Errors = sum(errors),
            ThroughputPerSec = sum(tput),
            SuccessRatePct = 100 - sum(errors) / sum(samples) * 100`;

export const qRunMeta = (sel: RunSelection) => `${SUMMARY_BASE}
${listFilter("test.plan.name", sel.plan)}
${listFilter("test.start.time", sel.run)}
| fields VUs = thread.num.threads,
         RampSec = thread.ramp.up.sec,
         Loops = thread.loop.count,
         TotalSamples = thread.total.samples,
         StartTime = test.start.time,
         EndTime = test.end.time,
         DurationMs = test.duration.ms
| limit 1`;

export const qSummaryTimeSeries = (sel: RunSelection, bucket: string = "1m") => `${SUMMARY_BASE}
${listFilter("test.plan.name", sel.plan)}
${listFilter("test.start.time", sel.run)}
${listFilter("test.script.name", sel.script)}
${SUMMARY_EXPAND_ROWS}
${listFilter("label[label]", sel.step)}
| fields timestamp, samples = toDouble(label[samples]), avg_ms = toDouble(label[average.ms]), err_pct = toDouble(label[error.percent]), threads = thread.num.threads
| fieldsAdd errors = samples * (err_pct / 100)
| summarize Throughput = sum(samples),
            AvgResponseMs = avg(avg_ms),
            ErrorCount = sum(errors),
            ActiveUsers = max(threads),
            by: { bin=bin(timestamp, ${bucket}) }
| sort bin asc`;

export const qSpansTimeSeries = (sel: RunSelection, bucket: string = "1m") => `${SPANS_BASE}
${listFilter("test_name", sel.plan)}
${listFilter("script_name", sel.script)}
${listFilter("step_name", sel.step)}
| summarize Throughput = count(),
            AvgResponseNs = avg(duration),
            ErrorCount = countIf(http.response.status_code >= 400),
            ActiveUsers = countDistinct(vu),
            by: { bin=bin(start_time, ${bucket}) }
| sort bin asc`;

export const qSpansTier = (sel: RunSelection) => `${SPANS_BASE}
${listFilter("test_name", sel.plan)}
${listFilter("script_name", sel.script)}
${listFilter("step_name", sel.step)}
| summarize RequestCount = count(),
            AvgResponseNs = avg(duration),
            P95ResponseNs = percentile(duration, 95),
            ErrorCount = countIf(http.response.status_code >= 400),
            CpuNs = avg(span.timing.cpu),
            CpuSelfNs = avg(span.timing.cpu_self),
            DbTimeNs = avg(db.result.duration_sum),
            DbRows = avg(db.result.fetch_size)`;

/* ===========================================================
 * Dynatrace POV (spans-driven)
 * =========================================================== */

export type DtSelection = {
  testName?: string;
  runId?: string;
  script?: string;
  step?: string;
  host?: string;
  processGroup?: string;
};

const DT_BASE = `fetch spans
| filter isNotNull(request_attribute.Load.Script.Name) and isNotNull(request_attribute.Load.Test.Name) and isNotNull(request_attribute.Test.Step.Name)
| fields script_name=request_attribute.Load.Script.Name,
         test_name=request_attribute.Load.Test.Name,
         run_id=request_attribute.Test.Run.Id,
         step_name=request_attribute.Test.Step.Name,
         vu=request_attribute.Test.Virtual.User,
         duration,
         http.response.status_code,
         start_time,
         span.timing.cpu,
         span.timing.cpu_self,
         dt.entity.host,
         dt.entity.process_group,
         k8s.workload.name,
         k8s.namespace.name,
         host.name`;

const dtFilters = (sel: DtSelection) => [
  listFilter("test_name", sel.testName),
  listFilter("run_id", sel.runId),
  listFilter("script_name", sel.script),
  listFilter("step_name", sel.step),
  listFilter("dt.entity.host", sel.host),
  listFilter("dt.entity.process_group", sel.processGroup),
].filter(Boolean).join("\n");

export const qDtRunIds = (sel: DtSelection) => `fetch spans
| filter isNotNull(request_attribute.Load.Test.Name) and isNotNull(request_attribute.Test.Run.Id)
${listFilter("request_attribute.Load.Test.Name", sel.testName)}
| summarize first_seen = min(start_time), by: { id = request_attribute.Test.Run.Id }
| sort first_seen desc
| limit 50`;

export const qDtRunMeta = (sel: DtSelection) => `${DT_BASE}
${dtFilters(sel)}
| summarize StartTime = min(start_time),
            EndTime = max(start_time),
            ActiveUsers = countDistinct(vu),
            RequestCount = count(),
            ErrorCount = countIf(http.response.status_code >= 400),
            HostCount = countDistinct(dt.entity.host),
            ServiceCount = countDistinct(k8s.workload.name)
| fieldsAdd DurationMs = (toLong(EndTime) - toLong(StartTime)) / 1000000`;

export const Q_DT_TEST_NAMES = `fetch spans
| filter isNotNull(request_attribute.Load.Test.Name)
| fields name=request_attribute.Load.Test.Name
| dedup name
| sort name asc`;

export const qDtScripts = (sel: DtSelection) => `fetch spans
| filter isNotNull(request_attribute.Load.Script.Name) and isNotNull(request_attribute.Load.Test.Name)
${listFilter("request_attribute.Load.Test.Name", sel.testName)}
| fields name=request_attribute.Load.Script.Name
| dedup name
| sort name asc`;

export const qDtSteps = (sel: DtSelection) => `fetch spans
| filter isNotNull(request_attribute.Load.Script.Name) and isNotNull(request_attribute.Load.Test.Name) and isNotNull(request_attribute.Test.Step.Name)
${listFilter("request_attribute.Load.Test.Name", sel.testName)}
${listFilter("request_attribute.Load.Script.Name", sel.script)}
| fields name=request_attribute.Test.Step.Name
| dedup name
| sort name asc`;

export const qDtHosts = (sel: DtSelection) => `fetch spans
| filter isNotNull(request_attribute.Test.Step.Name)
${listFilter("request_attribute.Load.Test.Name", sel.testName)}
| fields id=dt.entity.host
| dedup id
| filter isNotNull(id)
| sort id asc`;

export const qDtProcessGroups = (sel: DtSelection) => `fetch spans
| filter isNotNull(request_attribute.Test.Step.Name)
${listFilter("request_attribute.Load.Test.Name", sel.testName)}
| fields id=dt.entity.process_group
| dedup id
| filter isNotNull(id)
| sort id asc`;

export const qDtKpis = (sel: DtSelection) => `${DT_BASE}
${dtFilters(sel)}
| summarize ActiveUsers = countDistinct(vu),
            RequestCount = count(),
            SuccessRequests = countIf(http.response.status_code < 400),
            ErrorRequests = countIf(http.response.status_code >= 400),
            AvgResponseNs = avg(duration),
            P95ResponseNs = percentile(duration, 95)
| fieldsAdd SuccessRatePct = if(RequestCount > 0, 100.0 * SuccessRequests / RequestCount, else: 0),
            ErrorRatePct = if(RequestCount > 0, 100.0 * ErrorRequests / RequestCount, else: 0)`;

export const qDtSeries = (sel: DtSelection, bucket = "1m") => `${DT_BASE}
${dtFilters(sel)}
| summarize Throughput = count(),
            AvgResponseNs = avg(duration),
            ErrorCount = countIf(http.response.status_code >= 400),
            ActiveUsers = countDistinct(vu),
            by: { bin=bin(start_time, ${bucket}) }
| sort bin asc`;

export const qDtPerStep = (sel: DtSelection) => `${DT_BASE}
${dtFilters(sel)}
| summarize AvgResponseNs = avg(duration),
            Throughput = count(),
            SuccessRequests = countIf(http.response.status_code < 400),
            ErrorRequests = countIf(http.response.status_code >= 400),
            CpuNs = avg(span.timing.cpu),
            CpuSelfNs = avg(span.timing.cpu_self),
            by: { step_name }
| sort AvgResponseNs desc
| limit 20`;

export const qDtTopServices = (sel: DtSelection) => `${DT_BASE}
${dtFilters(sel)}
| filter isNotNull(k8s.workload.name)
| summarize AvgResponseNs = avg(duration),
            Throughput = count(),
            ErrorRequests = countIf(http.response.status_code >= 400),
            CpuNs = avg(span.timing.cpu),
            by: { service=k8s.workload.name, namespace=k8s.namespace.name }
| sort Throughput desc
| limit 10`;

export const qDtTopHosts = (sel: DtSelection) => `${DT_BASE}
${dtFilters(sel)}
| filter isNotNull(host.name)
| summarize AvgResponseNs = avg(duration),
            Throughput = count(),
            ErrorRequests = countIf(http.response.status_code >= 400),
            CpuNs = avg(span.timing.cpu),
            by: { host=host.name }
| sort Throughput desc
| limit 10`;

export const qHostMetric = (metric: string, hostFilter?: string) => `timeseries v = avg(${metric}), by: { dt.entity.host }, interval: 1m
${listFilter("dt.entity.host", hostFilter)}
| fieldsAdd name = entityName(dt.entity.host)`;

export const qProcessMetric = (metric: string, pgFilter?: string) => `timeseries v = avg(${metric}), by: { dt.entity.process_group }, interval: 1m
${listFilter("dt.entity.process_group", pgFilter)}
| fieldsAdd name = entityName(dt.entity.process_group)`;

/* ===========================================================
 * JMeter POV (bizevents summary + spans percentiles)
 * =========================================================== */

export const qPerLabel = (sel: RunSelection) => `${SUMMARY_BASE}
${listFilter("test.plan.name", sel.plan)}
${listFilter("test.start.time", sel.run)}
| sort timestamp desc
| limit 1
${SUMMARY_EXPAND_ROWS}
${listFilter("label[label]", sel.step)}
| fieldsAdd Samples = toLong(label[samples]),
            Error_Pct = toDouble(label[\`error.percent\`])
| fieldsAdd Errors = round(Samples * (Error_Pct / 100))
| fieldsAdd Successes = Samples - Errors
| fields Label = label[label],
         Samples,
         Successes,
         Errors,
         ErrorPct = Error_Pct,
         AvgMs = toDouble(label[\`average.ms\`]),
         MinMs = toDouble(label[\`min.ms\`]),
         MaxMs = toDouble(label[\`max.ms\`]),
         StdDevMs = toDouble(label[\`std.dev\`]),
         ThroughputSec = toDouble(label[\`throughput.sec\`]),
         RecvKBSec = toDouble(label[\`received.kb.sec\`]),
         SentKBSec = toDouble(label[\`sent.kb.sec\`]),
         AvgBytes = toDouble(label[\`avg.bytes\`])
| sort AvgMs desc`;

export const qSummaryAreaSeries = (sel: RunSelection, bucket = "1m") => `${SUMMARY_BASE}
${listFilter("test.plan.name", sel.plan)}
${listFilter("test.start.time", sel.run)}
${SUMMARY_EXPAND_ROWS}
${listFilter("label[label]", sel.step)}
| fields timestamp,
         samples = toLong(label[samples]),
         avg_ms = toDouble(label[\`average.ms\`]),
         threads = thread.num.threads
| summarize { Throughput = sum(samples), AvgResponseMs = avg(avg_ms), ActiveUsers = avg(threads) },
            by: { bin=bin(timestamp, ${bucket}) }
| sort bin asc`;

export const qPercentileSummary = (sel: RunSelection) => `${SPANS_BASE}
${listFilter("test_name", sel.plan)}
${listFilter("script_name", sel.script)}
${listFilter("step_name", sel.step)}
| summarize P50 = percentile(toDouble(duration)/1000000, 50),
            P90 = percentile(toDouble(duration)/1000000, 90),
            P95 = percentile(toDouble(duration)/1000000, 95),
            P99 = percentile(toDouble(duration)/1000000, 99)`;

export const qPercentileSeries = (sel: RunSelection, bucket = "30s") => `${SPANS_BASE}
${listFilter("test_name", sel.plan)}
${listFilter("script_name", sel.script)}
${listFilter("step_name", sel.step)}
| summarize { P50 = percentile(toDouble(duration)/1000000, 50),
              P90 = percentile(toDouble(duration)/1000000, 90),
              P95 = percentile(toDouble(duration)/1000000, 95),
              P99 = percentile(toDouble(duration)/1000000, 99) },
            by: { bin=bin(start_time, ${bucket}) }
| sort bin asc`;

export const qSlowestSteps = (sel: RunSelection) => `${SPANS_BASE}
${listFilter("test_name", sel.plan)}
${listFilter("script_name", sel.script)}
${listFilter("step_name", sel.step)}
| summarize Samples = count(),
            AvgMs = avg(toDouble(duration)/1000000),
            P50Ms = percentile(toDouble(duration)/1000000, 50),
            P95Ms = percentile(toDouble(duration)/1000000, 95),
            P99Ms = percentile(toDouble(duration)/1000000, 99),
            MaxMs = max(toDouble(duration)/1000000),
            by: { step = step_name, script = script_name }
| sort P95Ms desc
| limit 10`;

export const qTopFailingSteps = (sel: RunSelection) => `${SPANS_BASE}
${listFilter("test_name", sel.plan)}
${listFilter("script_name", sel.script)}
${listFilter("step_name", sel.step)}
| summarize Total = count(),
            Failures = countIf(http.response.status_code >= 400),
            by: { step = step_name, script = script_name }
| fieldsAdd ErrorRatePct = if(Total > 0, 100.0 * Failures / Total, else: 0)
| filter Failures > 0
| sort Failures desc
| limit 10`;

export const qHttpStatusDistribution = (sel: RunSelection) => `${SPANS_BASE}
${listFilter("test_name", sel.plan)}
${listFilter("script_name", sel.script)}
${listFilter("step_name", sel.step)}
| filter isNotNull(http.response.status_code)
| summarize Count = count(), by: { status = http.response.status_code }
| sort Count desc`;
