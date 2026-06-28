"use client";

import React from "react";
import { useTranslations } from "next-intl";
import type { FindingRecord, PrFile, SmartDiffFile, SmartDiffRole } from "@devdigest/shared";
import { FileCard, type DiffCommentApi } from "@/components/diff-viewer";
import { ROLE_ACCENT, groupStyles } from "./styles";

export function SmartDiffGroup({
  role,
  label,
  subtitle,
  files,
  fileMap,
  findingsByFile,
  defaultCollapsed,
  commenting,
  onFindingBadgeClick,
}: {
  role: SmartDiffRole;
  label: string;
  subtitle: string;
  files: SmartDiffFile[];
  fileMap: Map<string, PrFile>;
  findingsByFile: Map<string, FindingRecord[]>;
  defaultCollapsed: boolean;
  commenting?: DiffCommentApi;
  onFindingBadgeClick: (path: string, line: number) => void;
}) {
  const t = useTranslations("prReview.smartDiff");
  const [collapsed, setCollapsed] = React.useState(defaultCollapsed);

  return (
    <section style={{ marginBottom: 20 }}>
      <div style={groupStyles.header} onClick={() => setCollapsed((c) => !c)} role="button">
        <span style={groupStyles.dot(ROLE_ACCENT[role])} />
        <div style={groupStyles.titleBlock}>
          <div style={groupStyles.title}>{label}</div>
          <div style={groupStyles.subtitle}>{subtitle}</div>
        </div>
        <span style={groupStyles.count}>{t("filesCount", { count: files.length })}</span>
      </div>
      {!collapsed && (
        <div style={groupStyles.wrap}>
          {files.map((meta) => {
            const file = fileMap.get(meta.path) ?? {
              path: meta.path,
              additions: meta.additions,
              deletions: meta.deletions,
              patch: null,
            };
            const fileFindings = findingsByFile.get(meta.path) ?? [];
            const hasFindings = meta.finding_lines.length > 0;
            return (
              <FileCard
                key={meta.path}
                file={file}
                commenting={commenting}
                findings={fileFindings}
                defaultOpen={
                  hasFindings ||
                  (role !== "boilerplate" &&
                    (meta.additions + meta.deletions) <= 200)
                }
                onFindingsBadgeClick={() => {
                  const line = meta.finding_lines[0];
                  if (line != null) onFindingBadgeClick(meta.path, line);
                }}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
