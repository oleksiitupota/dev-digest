import type { CSSProperties } from "react";
import type { SmartDiffRole } from "@devdigest/shared";

export const ROLE_ACCENT: Record<SmartDiffRole, string> = {
  core: "var(--accent)",
  wiring: "var(--warn)",
  boilerplate: "var(--text-muted)",
};

export const groupStyles = {
  wrap: { display: "flex", flexDirection: "column", gap: 10 } satisfies CSSProperties,
  header: {
    display: "flex",
    alignItems: "flex-start",
    gap: 10,
    padding: "4px 0 8px",
  } satisfies CSSProperties,
  dot: (color: string): CSSProperties => ({
    width: 10,
    height: 10,
    borderRadius: 2,
    background: color,
    marginTop: 5,
    flexShrink: 0,
  }),
  titleBlock: { flex: 1, minWidth: 0 } satisfies CSSProperties,
  title: { fontSize: 14, fontWeight: 600, color: "var(--text-primary)" } satisfies CSSProperties,
  subtitle: { fontSize: 12, color: "var(--text-muted)", marginTop: 2 } satisfies CSSProperties,
  count: { fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" } satisfies CSSProperties,
  toggleRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  } satisfies CSSProperties,
  toggleGroup: { display: "flex", alignItems: "center", gap: 8 } satisfies CSSProperties,
  toggleLabel: (active: boolean): CSSProperties => ({
    fontSize: 13,
    fontWeight: active ? 600 : 400,
    color: active ? "var(--text-primary)" : "var(--text-muted)",
    cursor: "pointer",
  }),
  splitBanner: {
    border: "1px solid var(--border)",
    borderRadius: 8,
    padding: "12px 14px",
    background: "var(--bg-elevated)",
    marginBottom: 12,
  } satisfies CSSProperties,
  splitTitle: { fontSize: 13, fontWeight: 600, marginBottom: 4 } satisfies CSSProperties,
  splitBody: { fontSize: 12, color: "var(--text-muted)", marginBottom: 8 } satisfies CSSProperties,
  splitItem: { fontSize: 12, color: "var(--text-secondary)", marginTop: 4 } satisfies CSSProperties,
} as const;
