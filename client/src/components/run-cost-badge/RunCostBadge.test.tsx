import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { RunCostBadge, formatCostUsd } from "./RunCostBadge";

afterEach(cleanup);

describe("formatCostUsd", () => {
  it("formats all magnitude-aware cases", () => {
    expect(formatCostUsd(0.012)).toBe("$0.012");
    expect(formatCostUsd(0.014)).toBe("$0.014");
    expect(formatCostUsd(0.06)).toBe("$0.06");
    expect(formatCostUsd(0.0013)).toBe("$0.0013");
    expect(formatCostUsd(0)).toBe("$0.00");
    expect(formatCostUsd(null)).toBe("—");
  });
});

describe("RunCostBadge", () => {
  it("compact variant shows the cost only", () => {
    render(<RunCostBadge variant="compact" costUsd={0.012} />);
    expect(screen.getByText("$0.012")).toBeInTheDocument();
  });

  it("detailed variant shows cost · in→out", () => {
    render(
      <RunCostBadge
        variant="detailed"
        costUsd={0.014}
        tokensIn={8200}
        tokensOut={1300}
      />,
    );
    expect(screen.getByText("$0.014 · 8.2K→1.3K")).toBeInTheDocument();
  });

  it("renders an em dash for a null cost (never $0.00)", () => {
    render(<RunCostBadge variant="compact" costUsd={null} />);
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
  });

  it("detailed variant with null tokens shows just the cost", () => {
    render(
      <RunCostBadge
        variant="detailed"
        costUsd={0.014}
        tokensIn={null}
        tokensOut={null}
      />,
    );
    expect(screen.getByText("$0.014")).toBeInTheDocument();
    expect(screen.queryByText(/→/)).not.toBeInTheDocument();
  });
});
