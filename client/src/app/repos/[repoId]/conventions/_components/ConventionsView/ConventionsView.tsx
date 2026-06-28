"use client";

import React from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Button,
  EmptyState,
  ErrorState,
  FormField,
  Modal,
  ProgressBar,
  Skeleton,
  Textarea,
  TextInput,
  Toggle,
} from "@devdigest/ui";
import { AppShell } from "../../../../../../components/app-shell";
import { useActiveRepo } from "../../../../../../lib/repo-context";
import {
  useConventions,
  useExtractConventions,
  useUpdateConvention,
} from "../../../../../../lib/hooks/conventions";
import { useCreateSkillFromConventions } from "../../../../../../lib/hooks/skills";
import { githubBlobUrl } from "../../../../../../lib/github-urls";
import type { ConventionCandidate } from "@devdigest/shared";

export function ConventionsView() {
  const t = useTranslations("conventions");
  const params = useParams<{ repoId: string }>();
  const repoId = params.repoId;
  const { activeRepo } = useActiveRepo();
  const { data, isLoading, isError, refetch } = useConventions(repoId);
  const extract = useExtractConventions(repoId ?? "");
  const update = useUpdateConvention(repoId ?? "");
  const [createOpen, setCreateOpen] = React.useState(false);

  const candidates = data?.candidates ?? [];
  const accepted = candidates.filter((c) => c.accepted);

  if (!repoId) {
    return (
      <AppShell crumb={[{ label: t("page.crumbLab") }, { label: t("page.crumbConventions") }]}>
        <EmptyState icon="GitBranch" title="Select a repository" body="Pick a repo from the sidebar first." />
      </AppShell>
    );
  }

  return (
    <AppShell
      crumb={[
        { label: t("page.crumbLab") },
        { label: t("page.crumbConventions") },
        { label: activeRepo?.full_name ?? t("page.repoFallback") },
      ]}
    >
      {createOpen && (
        <CreateSkillModal
          repoId={repoId}
          repoName={activeRepo?.full_name ?? ""}
          accepted={accepted}
          onClose={() => setCreateOpen(false)}
        />
      )}
      <div style={{ padding: "24px 28px", maxWidth: 900 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 24 }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700 }}>
              {t("page.headingPrefix")}
              <span style={{ color: "var(--accent-text)" }}>{activeRepo?.full_name ?? t("page.repoFallback")}</span>
            </h1>
            <p style={{ color: "var(--text-secondary)", marginTop: 8 }}>{t("page.subtitle")}</p>
            {candidates.length > 0 && (
              <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 8 }}>
                {t("page.candidateCount", { count: candidates.length })}
              </p>
            )}
          </div>
          <Button
            kind="secondary"
            size="sm"
            onClick={() => extract.mutate()}
            disabled={extract.isPending}
          >
            {extract.isPending ? t("page.scanning") : candidates.length ? t("page.rescan") : t("page.runExtraction")}
          </Button>
          {accepted.length > 0 && (
            <Button kind="primary" size="sm" icon="Plus" onClick={() => setCreateOpen(true)}>
              Create skill
            </Button>
          )}
        </div>

        {extract.isError && <ErrorState body={t("page.extractionFailed")} />}
        {isLoading && <Skeleton height={120} />}
        {isError && <ErrorState body={t("page.loadError")} onRetry={() => refetch()} />}
        {!isLoading && candidates.length === 0 && (
          <EmptyState
            icon="FileText"
            title={t("page.empty.title")}
            body={t("page.empty.body")}
            cta={t("page.empty.cta")}
            onCta={() => extract.mutate()}
          />
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {candidates.map((c) => (
            <ConventionCard
              key={c.id}
              candidate={c}
              repoFullName={activeRepo?.full_name ?? ""}
              defaultBranch={activeRepo?.default_branch ?? "main"}
              onAccept={() => update.mutate({ conventionId: c.id, patch: { accepted: true } })}
              onReject={() => update.mutate({ conventionId: c.id, patch: { accepted: false } })}
            />
          ))}
        </div>
      </div>
    </AppShell>
  );
}

function ConventionCard({
  candidate,
  repoFullName,
  defaultBranch,
  onAccept,
  onReject,
}: {
  candidate: ConventionCandidate;
  repoFullName: string;
  defaultBranch: string;
  onAccept: () => void;
  onReject: () => void;
}) {
  const t = useTranslations("conventions");
  const evidenceUrl =
    candidate.evidence_path && repoFullName
      ? githubBlobUrl(
          repoFullName,
          defaultBranch,
          candidate.evidence_path,
          candidate.evidence_start_line ?? undefined,
          candidate.evidence_end_line ?? undefined,
        )
      : undefined;
  const evidenceLabel =
    candidate.evidence_path && candidate.evidence_start_line
      ? `${candidate.evidence_path}:${candidate.evidence_start_line}${
          candidate.evidence_end_line && candidate.evidence_end_line !== candidate.evidence_start_line
            ? `-${candidate.evidence_end_line}`
            : ""
        }`
      : candidate.evidence_path;

  return (
    <div
      style={{
        border: "1px solid var(--border)",
        borderRadius: 10,
        padding: 18,
        background: "var(--bg-surface)",
      }}
    >
      <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 8 }}>{candidate.rule}</div>
      {candidate.category && (
        <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>{candidate.category}</div>
      )}
      {evidenceLabel && (
        <a
          href={evidenceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mono"
          style={{ fontSize: 13, color: "var(--accent-text)" }}
        >
          {evidenceLabel}
        </a>
      )}
      <pre
        style={{
          marginTop: 12,
          padding: 12,
          borderRadius: 8,
          background: "var(--bg-primary)",
          fontSize: 12,
          overflow: "auto",
        }}
      >
        {candidate.evidence_snippet}
      </pre>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14 }}>
        <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{t("card.confidence")}</span>
        <ProgressBar value={candidate.confidence * 100} />
        <span className="mono tnum" style={{ fontSize: 13 }}>{Math.round(candidate.confidence * 100)}%</span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <Button
            kind={candidate.accepted ? "primary" : "secondary"}
            size="sm"
            onClick={onAccept}
          >
            {candidate.accepted ? t("card.accepted") : t("card.acceptAsSkill")}
          </Button>
          <Button kind="ghost" size="sm" onClick={onReject}>Reject</Button>
        </div>
      </div>
    </div>
  );
}

function CreateSkillModal({
  repoId,
  repoName,
  accepted,
  onClose,
}: {
  repoId: string;
  repoName: string;
  accepted: ConventionCandidate[];
  onClose: () => void;
}) {
  const t = useTranslations("conventions");
  const create = useCreateSkillFromConventions();
  const slug = repoName.split("/").pop() ?? "repo";
  const [name, setName] = React.useState(`${slug}-conventions`);
  const [description, setDescription] = React.useState(
    `${accepted.length} house conventions extracted from ${slug}`,
  );
  const [enabled, setEnabled] = React.useState(true);
  const previewBody = buildPreviewBody(name, accepted);

  return (
    <Modal onClose={onClose} title={t("createSkill.title")} width={640}>
      <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 16 }}>
        {t("createSkill.banner", { count: accepted.length, repo: slug })}
      </p>
      <FormField label={t("createSkill.name")}>
        <TextInput value={name} onChange={setName} />
      </FormField>
      <FormField label={t("createSkill.description")}>
        <TextInput value={description} onChange={setDescription} />
      </FormField>
      <label style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, fontSize: 14 }}>
        <Toggle on={enabled} onChange={setEnabled} size={16} />
        {t("createSkill.enabled")}
      </label>
      <FormField label={t("createSkill.body")}>
        <Textarea value={previewBody} onChange={() => undefined} rows={14} mono />
      </FormField>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
        <Button kind="secondary" onClick={onClose}>{t("createSkill.cancel")}</Button>
        <Button
          kind="primary"
          onClick={() =>
            create.mutate(
              {
                repo_id: repoId,
                convention_ids: accepted.map((c) => c.id),
                name,
                description,
                enabled,
              },
              { onSuccess: () => onClose() },
            )
          }
          disabled={create.isPending}
        >
          {t("createSkill.submit")}
        </Button>
      </div>
    </Modal>
  );
}

function buildPreviewBody(title: string, items: ConventionCandidate[]): string {
  const sections = items.map((c) => {
    const slug = (c.category ?? c.rule).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48);
    const loc =
      c.evidence_start_line != null
        ? `${c.evidence_path}:${c.evidence_start_line}`
        : c.evidence_path;
    return `## ${slug}\n${c.rule}\nEvidence: ${loc}`;
  });
  return [`# ${title}`, "", "Flag violations of these house rules. Cite file:line.", "", ...sections].join("\n");
}
