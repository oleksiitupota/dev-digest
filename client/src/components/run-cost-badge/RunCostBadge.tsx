import React from "react";
import { Badge } from "@devdigest/ui";

/**
 * Format a USD cost with magnitude-aware precision.
 *
 * Rules (these reproduce all four cost mockups):
 *  - `null`        → `"—"`
 *  - `0`           → `"$0.00"`
 *  - `>= 0.01`     → 3 decimals, then strip trailing zeros down to a min of 2
 *  - `0 < x < 0.01`→ 4 decimals (kept; sub-cent precision must stay visible)
 */
export function formatCostUsd(usd: number | null): string {
  if (usd === null) return "—";
  if (usd === 0) return "$0.00";

  if (usd >= 0.01) {
    // 3 dp, then strip trailing zeros but keep at least 2 decimals.
    let s = usd.toFixed(3);
    if (s.includes(".")) {
      s = s.replace(/0+$/, ""); // drop trailing zeros
      const [, frac = ""] = s.split(".");
      if (frac.length < 2) s = usd.toFixed(2); // re-pad to a min of 2 decimals
    }
    return `$${s}`;
  }

  // Sub-cent: keep 4 decimals.
  return `$${usd.toFixed(4)}`;
}

/** Format a token count as `"8.2K"` (one decimal place, thousands). */
function formatTokens(n: number): string {
  return `${(n / 1000).toFixed(1)}K`;
}

/**
 * Format the token-flow segment for the detailed variant, e.g. `"8.2K→1.3K"`.
 * Returns `null` when either side is missing so the caller can omit the segment.
 */
export function formatTokenFlow(
  tokensIn: number | null | undefined,
  tokensOut: number | null | undefined,
): string | null {
  if (tokensIn == null || tokensOut == null) return null;
  return `${formatTokens(tokensIn)}→${formatTokens(tokensOut)}`;
}

export interface RunCostBadgeProps {
  costUsd: number | null;
  tokensIn?: number | null;
  tokensOut?: number | null;
  variant: "compact" | "detailed";
}

/**
 * Cost badge for a review run. Independent of contract types — takes primitives.
 *
 *  - `variant="compact"`  → cost only, e.g. `$0.012`.
 *  - `variant="detailed"` → `$0.014 · 8.2K→1.3K` (cost · in→out). The token
 *    segment is omitted when either token count is null/undefined.
 *  - `costUsd === null`   → `—` for both variants (never `$0.00`).
 */
export function RunCostBadge({
  costUsd,
  tokensIn,
  tokensOut,
  variant,
}: RunCostBadgeProps) {
  const cost = formatCostUsd(costUsd);
  const flow =
    variant === "detailed" && costUsd !== null
      ? formatTokenFlow(tokensIn, tokensOut)
      : null;
  const label = flow ? `${cost} · ${flow}` : cost;

  return (
    <Badge mono icon="DollarSign">
      <span className="tnum">{label}</span>
    </Badge>
  );
}

export default RunCostBadge;
