"use client";

import React from "react";
import { useTranslations } from "next-intl";
import {
  Button,
  Drawer,
  EmptyState,
  ErrorState,
  FormField,
  Markdown,
  Skeleton,
  Tabs,
  Textarea,
  TextInput,
  Toggle,
  Badge,
} from "@devdigest/ui";
import { AppShell } from "../../../../components/app-shell";
import {
  useSkills,
  useUpdateSkill,
  useImportSkillFile,
  useImportSkillUrl,
} from "../../../../lib/hooks/skills";
import type { Skill, SkillType } from "@devdigest/shared";

const TYPE_OPTIONS: SkillType[] = ["rubric", "convention", "security", "custom"];

export function SkillsListView() {
  const t = useTranslations("skills");
  const { data: skills, isLoading, isError, refetch } = useSkills();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");

  const list = (skills ?? []).filter(
    (s) =>
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.description.toLowerCase().includes(search.toLowerCase()),
  );

  const selected = list.find((s) => s.id === selectedId) ?? list[0] ?? null;

  React.useEffect(() => {
    if (selected && selectedId !== selected.id) setSelectedId(selected.id);
  }, [selected, selectedId]);

  return (
    <AppShell crumb={[{ label: t("page.crumbLab") }, { label: t("page.crumbSkills") }]}>
      {drawerOpen && <ImportSkillDrawer onClose={() => setDrawerOpen(false)} />}
      <div style={{ display: "flex", height: "calc(100vh - 52px)" }}>
        <div
          style={{
            width: 320,
            borderRight: "1px solid var(--border)",
            display: "flex",
            flexDirection: "column",
            background: "var(--bg-surface)",
          }}
        >
          <div style={{ padding: 20, borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <h1 style={{ fontSize: 18, fontWeight: 700, flex: 1 }}>{t("page.heading")}</h1>
              <Button kind="primary" size="sm" icon="Plus" onClick={() => setDrawerOpen(true)}>
                {t("page.addSkill")}
              </Button>
            </div>
            <TextInput
              value={search}
              onChange={setSearch}
              placeholder={t("page.searchPlaceholder")}
            />
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: 8 }}>
            {isLoading && <Skeleton height={48} />}
            {isError && <ErrorState body={t("page.loadError")} onRetry={() => refetch()} />}
            {!isLoading && list.length === 0 && (
              <EmptyState
                icon="FileText"
                title={t("page.empty.title")}
                body={t("page.empty.body")}
                cta={t("page.empty.cta")}
                onCta={() => setDrawerOpen(true)}
              />
            )}
            {list.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "none",
                  cursor: "pointer",
                  background: selected?.id === s.id ? "var(--bg-hover)" : "transparent",
                  marginBottom: 4,
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                  {t(`listItem.type.${s.type}`)} · {t(`listItem.source.${s.source}`)}
                  {!s.enabled && ` · ${t("listItem.needsVetting")}`}
                </div>
              </button>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 0, padding: 28 }}>
          {!selected ? (
            <EmptyState
              icon="FileText"
              title={t("page.selectPrompt.title")}
              body={t("page.selectPrompt.body")}
            />
          ) : (
            <SkillPreview skill={selected} />
          )}
        </div>
      </div>
    </AppShell>
  );
}

function SkillPreview({ skill }: { skill: Skill }) {
  const t = useTranslations("skills");
  const update = useUpdateSkill();
  const [body, setBody] = React.useState(skill.body);
  const [enabled, setEnabled] = React.useState(skill.enabled);

  React.useEffect(() => {
    setBody(skill.body);
    setEnabled(skill.enabled);
  }, [skill.id, skill.body, skill.enabled]);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>{skill.name}</h2>
        <Badge color="var(--text-muted)" mono>{t("preview.version", { version: skill.version })}</Badge>
        {skill.source === "imported_url" && (
          <Badge color="var(--warn)">{t("preview.untrustedBadge")}</Badge>
        )}
        <div style={{ marginLeft: "auto", display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            {enabled ? t("preview.enabled") : t("preview.disabled")}
          </span>
          <Toggle on={enabled} onChange={setEnabled} size={16} />
          <Button
            kind="primary"
            size="sm"
            onClick={() => update.mutate({ id: skill.id, patch: { body, enabled } })}
            disabled={update.isPending}
          >
            {t("preview.save")}
          </Button>
        </div>
      </div>
      <p style={{ color: "var(--text-secondary)", marginBottom: 16 }}>{skill.description}</p>
      {skill.source === "imported_url" && (
        <p style={{ fontSize: 13, color: "var(--warn)", marginBottom: 16 }}>{t("preview.untrustedNotice")}</p>
      )}
      <FormField label={t("preview.bodyLabel")} hint={t("preview.bodyHint")}>
        <Textarea value={body} onChange={setBody} rows={18} mono />
      </FormField>
      <div style={{ marginTop: 20, border: "1px solid var(--border)", borderRadius: 8, padding: 16 }}>
        <Markdown>{body}</Markdown>
      </div>
    </div>
  );
}

function ImportSkillDrawer({ onClose }: { onClose: () => void }) {
  const t = useTranslations("skills");
  const [tab, setTab] = React.useState("file");
  const importFile = useImportSkillFile();
  const importUrl = useImportSkillUrl();
  const [name, setName] = React.useState("");
  const [body, setBody] = React.useState("");
  const [url, setUrl] = React.useState("");

  return (
    <Drawer onClose={onClose} title={t("drawer.title")} subtitle={t("drawer.subtitle")} width={520}>
      <Tabs
        tabs={[
          { key: "file", label: t("drawer.tabs.file") },
          { key: "url", label: t("drawer.tabs.url") },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "file" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
          <FormField label={t("file.nameLabel")} hint={t("file.nameHint")}>
            <TextInput value={name} onChange={setName} placeholder={t("file.namePlaceholder")} />
          </FormField>
          <FormField label={t("file.bodyLabel")} hint={t("file.bodyHint")}>
            <Textarea value={body} onChange={setBody} rows={12} mono placeholder={t("file.bodyPlaceholder")} />
          </FormField>
          <Button
            kind="primary"
            onClick={() =>
              importFile.mutate(
                { name: name || undefined, body },
                { onSuccess: () => onClose() },
              )
            }
            disabled={importFile.isPending || !body.trim()}
          >
            {importFile.isPending ? t("file.importing") : t("file.import")}
          </Button>
        </div>
      )}
      {tab === "url" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
          <FormField label={t("url.label")} hint={t("url.hint")}>
            <TextInput value={url} onChange={setUrl} placeholder={t("url.placeholder")} />
          </FormField>
          <Button
            kind="primary"
            onClick={() =>
              importUrl.mutate({ url }, { onSuccess: () => onClose() })
            }
            disabled={importUrl.isPending || !url.trim()}
          >
            {importUrl.isPending ? t("url.fetching") : t("url.import")}
          </Button>
        </div>
      )}
    </Drawer>
  );
}
