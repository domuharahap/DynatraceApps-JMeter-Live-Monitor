import React, { createContext, useContext, useState } from "react";
import type { TimeRange } from "./FilterBar";

type Ctx = {
  range: TimeRange;
  setRange: (r: TimeRange) => void;
};

const TimeframeContext = createContext<Ctx>({
  range: "24H",
  setRange: () => undefined,
});

export const useTimeframe = (): Ctx => useContext(TimeframeContext);

/**
 * App-wide source of truth for the selected time range.
 * The actual DQL `from:` / `to:` clause is injected per-query by
 * `withTimeframe()` in queries.ts — we deliberately do NOT wrap
 * the tree in DqlQueryParamsProvider, because this tenant's API
 * rejects both `now()-Xh` and `now-Xh` as defaultTimeframeStart values.
 * Inlining the timeframe inside each `fetch ...` query is what works.
 */
export const TimeframeProvider = ({ children }: { children: React.ReactNode }) => {
  const [range, setRange] = useState<TimeRange>("24H");
  return (
    <TimeframeContext.Provider value={{ range, setRange }}>
      {children}
    </TimeframeContext.Provider>
  );
};
