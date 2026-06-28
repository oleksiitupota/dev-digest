"use client";

import React from "react";
import { SectionLabel } from "@devdigest/ui";
import { IntentCard } from "../IntentCard";
import { usePullIntent, useRecomputeIntent } from "../../../../../../../lib/hooks/reviews";
import { s } from "./styles";

interface OverviewTabProps {
  prId: string | null;
  prBody: string | null | undefined;
}

export function OverviewTab({ prId, prBody }: OverviewTabProps) {
  const { data: intent, isLoading } = usePullIntent(prId);
  const recompute = useRecomputeIntent(prId);

  return (
    <>
      {prId && (
        <IntentCard
          intent={intent ?? null}
          isLoading={isLoading}
          isRecomputing={recompute.isPending}
          onRecompute={() => recompute.mutate()}
        />
      )}

      {prBody && (
        <section>
          <SectionLabel icon="MessageSquare">Description</SectionLabel>
          <div style={s.descriptionBox}>{prBody}</div>
        </section>
      )}
    </>
  );
}
