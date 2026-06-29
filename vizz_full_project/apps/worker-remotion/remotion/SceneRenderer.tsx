import React from "react";
import { AbsoluteFill } from "remotion";
import type { ContentBlock, Scene } from "./types";
import { TextBlockView } from "./blocks/TextBlockView";
import { StatBlockView } from "./blocks/StatBlockView";
import { ListBlockView } from "./blocks/ListBlockView";
import { QuoteBlockView } from "./blocks/QuoteBlockView";
import { ComparisonBlockView } from "./blocks/ComparisonBlockView";
import { CodeBlockView } from "./blocks/CodeBlockView";
import { MetricRowBlockView } from "./blocks/MetricRowBlockView";
import { EquationBlockView } from "./blocks/EquationBlockView";
import { PlotBlockView } from "./blocks/PlotBlockView";

interface Props {
  scene: Scene;
}

export const SceneRenderer: React.FC<Props> = ({ scene }) => {
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        gap: 40,
        padding: "8% 6%",
      }}
    >
      {scene.blocks.map((block, i) => (
        <BlockDispatch key={i} block={block} index={i} />
      ))}
    </AbsoluteFill>
  );
};

const BlockDispatch: React.FC<{ block: ContentBlock; index: number }> = ({
  block,
  index,
}) => {
  switch (block.kind) {
    case "text":
      return <TextBlockView block={block} index={index} />;
    case "stat":
      return <StatBlockView block={block} index={index} />;
    case "list":
      return <ListBlockView block={block} index={index} />;
    case "quote":
      return <QuoteBlockView block={block} index={index} />;
    case "comparison":
      return <ComparisonBlockView block={block} index={index} />;
    case "code":
      return <CodeBlockView block={block} index={index} />;
    case "metric_row":
      return <MetricRowBlockView block={block} index={index} />;
    case "equation":
      return <EquationBlockView block={block} index={index} />;
    case "plot":
      return <PlotBlockView block={block} index={index} />;
    default: {
      // Exhaustive — TS will complain if we miss a kind.
      const _exhaustive: never = block;
      return null;
    }
  }
};
