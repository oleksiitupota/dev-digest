import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface RawConventionCandidate {
  category: string;
  rule: string;
  evidence_path: string;
  evidence_start_line: number;
  evidence_end_line?: number | null;
  evidence_snippet: string;
  confidence: number;
}

export interface GroundingResult {
  kept: RawConventionCandidate[];
  dropped: { candidate: RawConventionCandidate; reason: string }[];
}

function normalizeSnippet(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

function lineRangeText(content: string, start: number, end?: number | null): string {
  const lines = content.split('\n');
  const lo = Math.max(1, start);
  const hi = Math.min(lines.length, end ?? start);
  return lines.slice(lo - 1, hi).join('\n');
}

function snippetMatchesRange(snippet: string, rangeText: string): boolean {
  const normSnippet = normalizeSnippet(snippet);
  const normRange = normalizeSnippet(rangeText);
  if (!normSnippet) return false;
  if (normRange.includes(normSnippet)) return true;
  // Allow partial match on a meaningful prefix (model may trim whitespace).
  const prefix = normSnippet.slice(0, Math.min(40, normSnippet.length));
  return prefix.length >= 12 && normRange.includes(prefix);
}

/**
 * Mechanical evidence gate — drop candidates whose file/line/snippet don't match
 * the cloned repo (same spirit as reviewer-core grounding).
 */
export async function groundConventionCandidates(
  cloneRoot: string,
  candidates: RawConventionCandidate[],
): Promise<GroundingResult> {
  const kept: RawConventionCandidate[] = [];
  const dropped: { candidate: RawConventionCandidate; reason: string }[] = [];

  for (const candidate of candidates) {
    const path = candidate.evidence_path?.trim();
    if (!path) {
      dropped.push({ candidate, reason: 'missing evidence_path' });
      continue;
    }

    const fullPath = join(cloneRoot, path);
    let content: string;
    try {
      content = await readFile(fullPath, 'utf8');
    } catch {
      dropped.push({ candidate, reason: `file '${path}' not found in clone` });
      continue;
    }

    const start = candidate.evidence_start_line;
    if (!Number.isFinite(start) || start < 1) {
      dropped.push({ candidate, reason: 'invalid evidence_start_line' });
      continue;
    }

    const lines = content.split('\n');
    if (start > lines.length) {
      dropped.push({
        candidate,
        reason: `line ${start} out of range for '${path}' (${lines.length} lines)`,
      });
      continue;
    }

    const end = candidate.evidence_end_line ?? start;
    if (end < start) {
      dropped.push({ candidate, reason: 'evidence_end_line before start_line' });
      continue;
    }

    const rangeText = lineRangeText(content, start, end);
    if (!snippetMatchesRange(candidate.evidence_snippet, rangeText)) {
      dropped.push({
        candidate,
        reason: `snippet does not match lines ${start}-${end} in '${path}'`,
      });
      continue;
    }

    kept.push(candidate);
  }

  return { kept, dropped };
}
