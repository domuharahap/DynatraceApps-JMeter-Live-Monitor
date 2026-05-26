import React from "react";
import Borders from "@dynatrace/strato-design-tokens/borders";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";
import { WarningIcon, XmarkIcon } from "@dynatrace/strato-icons";

type Props = {
  title: string;
  detail: string;
  onClose?: () => void;
};

export const AlertBanner = ({ title, detail, onClose }: Props) => {
  return (
    <Flex
      alignItems="center"
      gap={12}
      className="bam-soft-pulse"
      style={{
        padding: "10px 14px",
        borderRadius: Borders.Radius.Container.Default,
        background: "rgba(244,163,0,0.10)",
        border: "1px solid rgba(244,163,0,0.45)",
        color: Colors.Text.Warning.Default,
      }}
    >
      <WarningIcon />
      <span style={{ fontWeight: 700 }}>{title}</span>
      <span style={{ opacity: 0.9 }}>{detail}</span>
      {onClose && (
        <button
          onClick={onClose}
          aria-label="Dismiss"
          style={{
            marginLeft: "auto",
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: "inherit",
            display: "inline-flex",
          }}
        >
          <XmarkIcon />
        </button>
      )}
    </Flex>
  );
};
