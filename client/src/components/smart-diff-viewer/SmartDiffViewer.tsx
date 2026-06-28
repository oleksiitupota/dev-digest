/* SmartDiffViewer — reviewer-ordered diff: core → wiring → boilerplate.
   Overlays finding counts/lines from the latest review (no extra LLM call). */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Toggle } from "@devdigest/ui";
import type { FindingRecord, PrFile, SmartDiff, SmartDiffRole } from "@devdigest/shared";
import { DiffViewer, type DiffCommentApi } from "@/components/diff-viewer";
import { useSmartDiff } from "@/lib/hooks/smart-diff";
import { SmartDiffGroup } from "./SmartDiffGroup";
import { groupStyles } from "./styles";

const ROLE_I18N: Record<
  SmartDiffRole,
  { label: "coreLabel" | "wiringLabel" | "boilerplateLabel"; subtitle: string }
> = {
  core: { label: "coreLabel", subtitle: "coreSubtitle" },
  wiring: { label: "wiringLabel", subtitle: "wiringSubtitle" },
  boilerplate: { label: "boilerplateLabel", subtitle: "boilerplateSubtitle" },
};

function findingsByFile(findings: FindingRecord[]): Map<string, FindingRecord[]> {
  const map = new Map<string, FindingRecord[]>();
  for (const f of findings) {
    const list = map.get(f.file) ?? [];
    list.push(f);
    map.set(f.file, list);
  }
  return map;
}

function patchByPath(files: PrFile[]): Map<string, PrFile> {
  return new Map(files.map((f) => [f.path, f]));
}

export function SmartDiffViewer({
  prId,
  files,
  findings,
  commenting,
}: {
  prId: string | null;
  files: PrFile[];
  findings: FindingRecord[];
  commenting?: DiffCommentApi;
}) {
  const t = useTranslations("prReview.smartDiff");
  const { data: smartDiff, isLoading } = useSmartDiff(prId);
  const [smartOrder, setSmartOrder] = React.useState(true);
  const [scrollTarget, setScrollTarget] = React.useState<{ path: string; line: number } | null>(
    null,
  );

  const fileMap = React.useMemo(() => patchByPath(files), [files]);
  const findingMap = React.useMemo(() => findingsByFile(findings), [findings]);

  const onFindingBadgeClick = (path: string, line: number) => {
    setScrollTarget({ path, line });
  };

  React.useEffect(() => {
    if (!scrollTarget) return;
    const id = `diff-line-${scrollTarget.path}-${scrollTarget.line}`;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.style.outline = "2px solid var(--accent)";
      const timer = window.setTimeout(() => {
        el.style.outline = "";
        setScrollTarget(null);
      }, 1800);
      return () => window.clearTimeout(timer);
    }
    setScrollTarget(null);
  }, [scrollTarget]);

  if (!smartOrder) {
    return (
      <>
        <ToggleBar smartOrder={smartOrder} onChange={setSmartOrder} />
        <DiffViewer files={files} commenting={commenting} findingsByFile={findingMap} />
      </>
    );
  }

  if (isLoading || !smartDiff) {
    return (
      <>
        <ToggleBar smartOrder={smartOrder} onChange={setSmartOrder} />
        <DiffViewer files={files} commenting={commenting} findingsByFile={findingMap} />
      </>
    );
  }

  return (
    <>
      <ToggleBar smartOrder={smartOrder} onChange={setSmartOrder} />
      <SplitSuggestion split={smartDiff.split_suggestion} />
      {smartDiff.groups.map((group) => (
        <SmartDiffGroup
          key={group.role}
          role={group.role}
          label={t(ROLE_I18N[group.role].label)}
          subtitle={t(ROLE_I18N[group.role].subtitle)}
          files={group.files}
          fileMap={fileMap}
          findingsByFile={findingMap}
          defaultCollapsed={group.role === "boilerplate"}
          commenting={commenting}
          onFindingBadgeClick={onFindingBadgeClick}
        />
      ))}
    </>
  );
}

function ToggleBar({
  smartOrder,
  onChange,
}: {
  smartOrder: boolean;
  onChange: (v: boolean) => void;
}) {
  const t = useTranslations("prReview.smartDiff");
  return (
    <div style={groupStyles.toggleRow}>
      <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", letterSpacing: "0.06em" }}>
        {t("groupedByRole").toUpperCase()}
      </span>
      <div style={groupStyles.toggleGroup}>
        <span style={groupStyles.toggleLabel(smartOrder)} onClick={() => onChange(true)}>
          {t("smartOrder")}
        </span>
        <Toggle on={smartOrder} onChange={onChange} />
        <span style={groupStyles.toggleLabel(!smartOrder)} onClick={() => onChange(false)}>
          {t("originalOrder")}
        </span>
      </div>
    </div>
  );
}

function SplitSuggestion({ split }: { split: SmartDiff["split_suggestion"] }) {
  const t = useTranslations("prReview.smartDiff");
  if (!split.too_big) return null;
  return (
    <div style={groupStyles.splitBanner}>
      <div style={groupStyles.splitTitle}>{t("largeTitle", { lines: split.total_lines })}</div>
      <div style={groupStyles.splitBody}>{t("largeBody")}</div>
      {split.proposed_splits.map((s) => (
        <div key={s.name} style={groupStyles.splitItem}>
          <strong>{s.name}</strong> — {s.files.join(", ")}
        </div>
      ))}
    </div>
  );
}
