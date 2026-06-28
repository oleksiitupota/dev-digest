"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Button, Checkbox } from "@devdigest/ui";
import type { Agent } from "@devdigest/shared";
import { useAgentSkills, useSetAgentSkills } from "../../../../../../../lib/hooks/agents";
import { useSkills } from "../../../../../../../lib/hooks/skills";

/** Skills tab — attach workspace skills to this agent (ordered). */
export function SkillsTab({ agent }: { agent: Agent }) {
  const t = useTranslations("agents");
  const { data: linked } = useAgentSkills(agent.id);
  const { data: allSkills } = useSkills();
  const setSkills = useSetAgentSkills(agent.id);
  const [selected, setSelected] = React.useState<string[]>([]);

  React.useEffect(() => {
    setSelected((linked ?? []).map((l) => l.skill.id));
  }, [linked]);

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const save = () => setSkills.mutate(selected);

  return (
    <div style={{ padding: "24px 28px", maxWidth: 720 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, flex: 1 }}>{t("editor.tabs.skills")}</h2>
        <Button kind="primary" size="sm" onClick={save} disabled={setSkills.isPending}>
          Save linked skills
        </Button>
      </div>
      <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 20 }}>
        Enabled skills are injected into this agent&apos;s review prompt.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {(allSkills ?? []).map((skill) => (
          <label
            key={skill.id}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
              padding: 14,
              border: "1px solid var(--border)",
              borderRadius: 8,
              cursor: "pointer",
              background: selected.includes(skill.id) ? "var(--bg-hover)" : "var(--bg-surface)",
            }}
          >
            <Checkbox checked={selected.includes(skill.id)} onChange={() => toggle(skill.id)} />
            <div>
              <div style={{ fontWeight: 600 }}>{skill.name}</div>
              <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>
                {skill.description}
                {!skill.enabled && " · disabled"}
              </div>
            </div>
          </label>
        ))}
        {(allSkills ?? []).length === 0 && (
          <p style={{ color: "var(--text-muted)" }}>No skills yet — import or create one in Skills.</p>
        )}
      </div>
    </div>
  );
}
