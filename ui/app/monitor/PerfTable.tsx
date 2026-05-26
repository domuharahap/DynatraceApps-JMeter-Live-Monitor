import React from "react";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";
import { PanelShell } from "./PanelShell";

export type Column<T> = {
  key: string;
  header: string;
  align?: "left" | "right";
  accessor: (row: T) => React.ReactNode;
  tone?: (row: T) => "default" | "warning" | "critical" | "success" | undefined;
  width?: number | string;
};

const TONE: Record<string, string> = {
  warning: "#f4a300",
  critical: "#ef4747",
  success: "#36c46a",
};

type Props<T> = {
  title: string;
  subtitle?: string;
  columns: Column<T>[];
  rows: T[];
  emptyHint?: string;
};

export function PerfTable<T>({ title, subtitle, columns, rows, emptyHint = "No rows" }: Props<T>) {
  return (
    <PanelShell title={title} subtitle={subtitle}>
      <div style={{ width: "100%", overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 12,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  style={{
                    textAlign: c.align ?? "left",
                    padding: "8px 10px",
                    borderBottom: `1px solid ${Colors.Border.Neutral.Default}`,
                    fontSize: 10,
                    letterSpacing: 0.6,
                    textTransform: "uppercase",
                    opacity: 0.65,
                    fontWeight: 700,
                    width: c.width,
                  }}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{ padding: "16px 10px", opacity: 0.55, fontSize: 12 }}
                >
                  {emptyHint}
                </td>
              </tr>
            )}
            {rows.map((row, ri) => (
              <tr key={ri}>
                {columns.map((c) => {
                  const t = c.tone?.(row);
                  return (
                    <td
                      key={c.key}
                      style={{
                        textAlign: c.align ?? "left",
                        padding: "8px 10px",
                        borderBottom: `1px solid ${Colors.Border.Neutral.Default}33`,
                        color: t ? TONE[t] : "inherit",
                        fontWeight: t ? 700 : 500,
                      }}
                    >
                      {c.accessor(row)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Flex justifyContent="flex-end">
        <span style={{ fontSize: 11, opacity: 0.5 }}>
          {rows.length > 0 ? `${rows.length} row${rows.length === 1 ? "" : "s"}` : ""}
        </span>
      </Flex>
    </PanelShell>
  );
}
