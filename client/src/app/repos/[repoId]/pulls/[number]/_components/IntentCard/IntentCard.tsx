"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Card, SectionLabel, Button, Badge, Skeleton, IconBtn } from "@devdigest/ui";
import type { PrIntentRecord } from "@devdigest/shared";
import { s } from "./styles";

interface IntentCardProps {
  intent: PrIntentRecord | null | undefined;
  isLoading: boolean;
  isRecomputing: boolean;
  onRecompute: () => void;
}

function severityColor(sev: string): string {
  if (sev === "high") return "var(--danger)";
  if (sev === "medium") return "var(--warn)";
  return "var(--text-muted)";
}

export function IntentCard({ intent, isLoading, isRecomputing, onRecompute }: IntentCardProps) {
  const t = useTranslations("brief.intentCard");

  if (isLoading) {
    return (
      <Card>
        <Skeleton height={18} width={120} />
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <Skeleton height={14} />
          <Skeleton height={14} width="80%" />
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div style={s.header}>
        <SectionLabel icon="Target">{t("title")}</SectionLabel>
        <div style={s.headerActions}>
          {intent?.stale && (
            <Badge dot color="var(--warn)" bg="transparent">
              {t("stale")}
            </Badge>
          )}
          <IconBtn
            icon="RefreshCw"
            label={t("recompute")}
            onClick={isRecomputing ? undefined : onRecompute}
          />
        </div>
      </div>

      {!intent ? (
        <div style={s.empty}>
          <p style={s.emptyText}>{t("empty")}</p>
          <Button kind="secondary" size="sm" icon="Sparkles" onClick={onRecompute} disabled={isRecomputing}>
            {isRecomputing ? t("computing") : t("compute")}
          </Button>
        </div>
      ) : (
        <>
          <p style={s.summary}>{intent.intent}</p>

          <div style={s.columns}>
            <div>
              <div style={s.scopeLabel}>{t("inScope")}</div>
              <ul style={s.list}>
                {intent.in_scope.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <div style={s.scopeLabel}>{t("outOfScope")}</div>
              <ul style={s.list}>
                {intent.out_of_scope.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {intent.risk_areas.length > 0 && (
            <div style={s.risks}>
              <div style={s.scopeLabel}>{t("riskAreas")}</div>
              <div style={s.riskRow}>
                {intent.risk_areas.map((r) => (
                  <Badge key={`${r.kind}-${r.title}`} icon="Shield" color={severityColor(r.severity)}>
                    {r.title}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
