import React from "react";
import Borders from "@dynatrace/strato-design-tokens/borders";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";

export type FilterOption = { value: string; label: string };

export type Filter = {
  key: string;
  label: string;
  value: string;
  options: FilterOption[];
  placeholder?: string;
  isLoading?: boolean;
  disabled?: boolean;
};

const TIME_RANGES = ["15M", "1H", "6H", "24H", "7D", "Custom"] as const;
export type TimeRange = (typeof TIME_RANGES)[number];

type Props = {
  filters: Filter[];
  onFilterChange: (key: string, value: string) => void;
  range: TimeRange;
  onRangeChange: (r: TimeRange) => void;
  rightSlot?: React.ReactNode;
};

const fieldStyle: React.CSSProperties = {
  appearance: "none",
  background: Colors.Background.Surface.Default,
  border: `1px solid ${Colors.Border.Neutral.Default}`,
  color: Colors.Text.Neutral.Default,
  borderRadius: Borders.Radius.Container.Default,
  padding: "8px 28px 8px 12px",
  fontSize: 13,
  minWidth: 180,
  cursor: "pointer",
};

const ALL_VALUE = "__ALL__";
export const ALL = ALL_VALUE;

export const FilterBar = ({
  filters,
  onFilterChange,
  range,
  onRangeChange,
  rightSlot,
}: Props) => {
  return (
    <Flex
      alignItems="center"
      gap={12}
      flexWrap="wrap"
      style={{
        padding: "10px 16px",
        background: Colors.Background.Surface.Default,
        borderRadius: Borders.Radius.Container.Default,
        border: `1px solid ${Colors.Border.Neutral.Default}`,
      }}
    >
      {filters.map((f) => {
        const disabled = f.disabled || f.options.length === 0;
        return (
          <Flex key={f.key} flexDirection="column" gap={2}>
            <span
              style={{
                fontSize: 10,
                letterSpacing: 0.7,
                textTransform: "uppercase",
                opacity: 0.6,
              }}
            >
              {f.label}
              {f.isLoading && (
                <span style={{ marginLeft: 6, opacity: 0.5 }}>loading…</span>
              )}
            </span>
            <div style={{ position: "relative" }}>
              <select
                value={f.value || ALL_VALUE}
                disabled={disabled}
                onChange={(e) =>
                  onFilterChange(f.key, e.target.value === ALL_VALUE ? "" : e.target.value)
                }
                style={{
                  ...fieldStyle,
                  opacity: disabled ? 0.55 : 1,
                  cursor: disabled ? "not-allowed" : "pointer",
                }}
              >
                <option value={ALL_VALUE}>{f.placeholder ?? "All"}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <span
                aria-hidden
                style={{
                  position: "absolute",
                  top: "50%",
                  right: 10,
                  transform: "translateY(-50%)",
                  pointerEvents: "none",
                  opacity: 0.6,
                  fontSize: 10,
                }}
              >
                ▾
              </span>
            </div>
          </Flex>
        );
      })}

      <Flex
        gap={0}
        style={{
          marginLeft: "auto",
          border: `1px solid ${Colors.Border.Neutral.Default}`,
          borderRadius: Borders.Radius.Container.Default,
          overflow: "hidden",
        }}
      >
        {TIME_RANGES.map((r) => {
          const active = r === range;
          return (
            <button
              key={r}
              onClick={() => onRangeChange(r)}
              style={{
                padding: "8px 12px",
                background: active ? "#00b8a9" : "transparent",
                color: active ? "#fff" : Colors.Text.Neutral.Default,
                border: "none",
                cursor: "pointer",
                fontWeight: active ? 700 : 500,
                fontSize: 12,
              }}
            >
              {r}
            </button>
          );
        })}
      </Flex>

      {rightSlot && <div>{rightSlot}</div>}
    </Flex>
  );
};
