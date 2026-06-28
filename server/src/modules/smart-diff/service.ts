import type { SmartDiff, SmartDiffFile, SmartDiffGroup, SmartDiffRole } from '@devdigest/shared';
import type { Db } from '../../db/client.js';
import type { FindingRow } from '../../db/rows.js';
import * as pullRepo from '../reviews/repository/pull.repo.js';
import * as reviewRepo from '../reviews/repository/review.repo.js';
import { classifyFileRole } from './classify.js';
import {
  ROLE_ORDER,
  SPLIT_TOO_BIG_FILE_THRESHOLD,
  SPLIT_TOO_BIG_LINE_THRESHOLD,
} from './constants.js';

type PrFileRow = Awaited<ReturnType<typeof pullRepo.getPrFiles>>[number];

function linesForFinding(f: FindingRow): number[] {
  const out: number[] = [];
  for (let ln = f.startLine; ln <= f.endLine; ln++) out.push(ln);
  return out;
}

function findingLinesForFile(findings: FindingRow[], path: string): number[] {
  const lines = new Set<number>();
  for (const f of findings) {
    if (f.file !== path) continue;
    for (const ln of linesForFinding(f)) lines.add(ln);
  }
  return [...lines].sort((a, b) => a - b);
}

function sortFiles(a: SmartDiffFile, b: SmartDiffFile): number {
  const af = a.finding_lines.length;
  const bf = b.finding_lines.length;
  if (af !== bf) return bf - af;
  const aLines = a.additions + a.deletions;
  const bLines = b.additions + b.deletions;
  return bLines - aLines || a.path.localeCompare(b.path);
}

function toSmartDiffFile(row: PrFileRow, findings: FindingRow[]): SmartDiffFile {
  return {
    path: row.path,
    additions: row.additions,
    deletions: row.deletions,
    finding_lines: findingLinesForFile(findings, row.path),
  };
}

function proposeSplits(paths: string[]): SmartDiff['split_suggestion']['proposed_splits'] {
  const byDir = new Map<string, string[]>();
  for (const path of paths) {
    const slash = path.indexOf('/');
    const dir = slash >= 0 ? path.slice(0, slash) : '.';
    const list = byDir.get(dir) ?? [];
    list.push(path);
    byDir.set(dir, list);
  }
  return [...byDir.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, files]) => ({ name: name === '.' ? 'root' : name, files: files.sort() }));
}

export async function buildSmartDiff(db: Db, prId: string): Promise<SmartDiff> {
  const files = await pullRepo.getPrFiles(db, prId);
  const reviewRows = await reviewRepo.reviewsForPull(db, prId);
  const latestReview = reviewRows.find((r) => r.review.kind === 'review');
  const findings = latestReview?.findings ?? [];

  const byRole = new Map<SmartDiffRole, SmartDiffFile[]>();
  for (const role of ROLE_ORDER) byRole.set(role, []);

  let totalLines = 0;
  for (const row of files) {
    totalLines += row.additions + row.deletions;
    const role = classifyFileRole(row.path);
    byRole.get(role)!.push(toSmartDiffFile(row, findings));
  }

  for (const role of ROLE_ORDER) {
    byRole.get(role)!.sort(sortFiles);
  }

  const groups: SmartDiffGroup[] = ROLE_ORDER.map((role) => ({
    role,
    files: byRole.get(role)!,
  })).filter((g) => g.files.length > 0);

  const tooBig =
    totalLines > SPLIT_TOO_BIG_LINE_THRESHOLD || files.length > SPLIT_TOO_BIG_FILE_THRESHOLD;

  return {
    groups,
    split_suggestion: {
      too_big: tooBig,
      total_lines: totalLines,
      proposed_splits: tooBig ? proposeSplits(files.map((f) => f.path)) : [],
    },
  };
}
