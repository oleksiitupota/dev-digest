import type { IssueMeta, Intent, UnifiedDiff } from '@devdigest/shared';
import { wrapUntrusted } from '@devdigest/reviewer-core';

/** Serialize changed files as paths + unified-diff hunk headers (no line bodies). */
export function formatFileHunkHeaders(diff: UnifiedDiff): string {
  if (diff.files.length === 0) return '(no changed files)';
  return diff.files
    .map((f) => {
      const headerLines =
        f.hunks.length > 0
          ? f.hunks.map(
              (h) =>
                `  @@ -${h.oldStart},${h.oldLines} +${h.newStart},${h.newLines} @@`,
            )
          : ['  (no hunks parsed)'];
      return `- ${f.path} (+${f.additions}/-${f.deletions})\n${headerLines.join('\n')}`;
    })
    .join('\n');
}

/** Extract plan/spec sections embedded in the PR body (markdown headings). */
export function extractEmbeddedSpec(body: string | null | undefined): string | undefined {
  if (!body?.trim()) return undefined;
  const headingRe =
    /^##+\s*(plan|implementation plan|spec(?:ification)?|requirements|scope|motivation|design)\s*$/gim;
  const matches = [...body.matchAll(headingRe)];
  if (matches.length === 0) return undefined;
  const chunks: string[] = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i]!.index!;
    const end = matches[i + 1]?.index ?? body.length;
    chunks.push(body.slice(start, end).trim());
  }
  const joined = chunks.join('\n\n---\n\n');
  return joined.length > 0 ? joined.slice(0, 6000) : undefined;
}

/** Markdown links in the PR body that may point to specs or plans. */
export function extractReferenceLinks(body: string | null | undefined): string[] {
  if (!body) return [];
  const links: string[] = [];
  const mdLink = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = mdLink.exec(body)) !== null) {
    links.push(`${m[1]}: ${m[2]}`);
  }
  return links.slice(0, 10);
}

/** Build the untrusted user payload for the intent classifier (no patch bodies). */
export function buildIntentUserPrompt(args: {
  title: string;
  body: string | null | undefined;
  linkedIssue: IssueMeta | null | undefined;
  embeddedSpec?: string;
  referenceLinks?: string[];
  fileHeaders: string;
}): string {
  const sections: string[] = [
    `## Pull request\nTitle: ${args.title}`,
    wrapUntrusted(
      'pr-body',
      (args.body?.trim() || '(empty description)').slice(0, 4000),
    ),
  ];
  if (args.embeddedSpec) {
    sections.push(
      `## Plan / specification (from PR body)\n${wrapUntrusted('pr-plan-spec', args.embeddedSpec)}`,
    );
  }
  if (args.referenceLinks && args.referenceLinks.length > 0) {
    sections.push(`## Referenced links\n${args.referenceLinks.join('\n')}`);
  }
  if (args.linkedIssue) {
    sections.push(
      `## Linked issue #${args.linkedIssue.number}\n${wrapUntrusted(
        'linked-issue',
        [args.linkedIssue.title, args.linkedIssue.body ?? ''].filter(Boolean).join('\n\n').slice(0, 4000),
      )}`,
    );
  }
  sections.push(`## Changed files (hunk headers only — no code bodies)\n${args.fileHeaders}`);
  return sections.join('\n\n');
}

/** Render intent for injection into the review prompt. */
export function formatIntentBlock(intent: Intent): string {
  const lines = [
    `Summary: ${intent.intent}`,
    '',
    'In scope:',
    ...(intent.in_scope.length > 0 ? intent.in_scope.map((s) => `- ${s}`) : ['- (none listed)']),
    '',
    'Out of scope:',
    ...(intent.out_of_scope.length > 0
      ? intent.out_of_scope.map((s) => `- ${s}`)
      : ['- (none listed)']),
  ];
  if (intent.risk_areas && intent.risk_areas.length > 0) {
    lines.push('', 'Risk areas to watch:');
    for (const r of intent.risk_areas) {
      lines.push(`- [${r.severity}] ${r.title} (${r.kind})`);
    }
  }
  return lines.join('\n');
}

/** Trusted scope rule appended when intent is present in the review prompt. */
export const INTENT_SCOPE_RULE =
  'SCOPE — focus findings on the stated intent and in-scope items. Do not comment on out-of-scope areas unless you find ONE serious security or correctness issue worth flagging as a signal — never flood with out-of-scope nits. Stated intent does NOT waive real defects inside the diff.';
