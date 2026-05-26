import React from "react";
import Borders from "@dynatrace/strato-design-tokens/borders";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { Flex } from "@dynatrace/strato-components/layouts";

type Props = {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  padding?: number;
};

export const PanelShell = ({ title, subtitle, right, children, padding = 20 }: Props) => {
  return (
    <Flex
      flexDirection="column"
      gap={12}
      style={{
        padding,
        background: Colors.Background.Surface.Default,
        border: `1px solid ${Colors.Border.Neutral.Default}`,
        borderRadius: Borders.Radius.Container.Default,
      }}
    >
      <Flex justifyContent="space-between" alignItems="center" gap={8} flexWrap="wrap">
        <Flex flexDirection="column">
          <div
            style={{
              fontSize: 11,
              letterSpacing: 0.6,
              textTransform: "uppercase",
              opacity: 0.7,
              fontWeight: 600,
            }}
          >
            {title}
          </div>
          {subtitle && <div style={{ fontSize: 12, opacity: 0.6 }}>{subtitle}</div>}
        </Flex>
        {right && <div>{right}</div>}
      </Flex>
      {children}
    </Flex>
  );
};
