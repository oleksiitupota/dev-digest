import type { PromptAssembly } from '@devdigest/shared';

/** Token-oriented summary of an assembled review prompt (for Live Log / traces). */
export function summarizePromptAssembly(assembly: PromptAssembly): Record<string, number | boolean> {
  const len = (s: string | null | undefined) => (s?.length ?? 0);
  return {
    system_chars: len(assembly.system),
    skills_chars: len(assembly.skills),
    memory_chars: len(assembly.memory),
    specs_chars: len(assembly.specs),
    callers_chars: len(assembly.callers),
    repo_map_chars: len(assembly.repo_map),
    pr_description_chars: len(assembly.pr_description),
    intent_chars: len(assembly.intent),
    user_total_chars: len(assembly.user),
    has_intent: len(assembly.intent) > 0,
    has_pr_description: len(assembly.pr_description) > 0,
    has_callers: len(assembly.callers) > 0,
    has_repo_map: len(assembly.repo_map) > 0,
  };
}
