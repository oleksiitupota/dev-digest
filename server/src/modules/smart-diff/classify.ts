import type { SmartDiffRole } from '@devdigest/shared';
import {
  BOILERPLATE_PATH_PATTERNS,
  LOCK_FILE_BASENAMES,
  WIRING_BASENAMES,
  WIRING_PATH_PATTERNS,
} from './constants.js';

function basename(path: string): string {
  const i = path.lastIndexOf('/');
  return i >= 0 ? path.slice(i + 1) : path;
}

function isLockFile(path: string): boolean {
  const base = basename(path);
  return (LOCK_FILE_BASENAMES as readonly string[]).includes(base);
}

function matchesAny(path: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(path));
}

/**
 * Deterministic file role from path patterns only — no LLM.
 * Priority: lock/boilerplate patterns → wiring → core (default).
 */
export function classifyFileRole(path: string): SmartDiffRole {
  if (isLockFile(path) || matchesAny(path, BOILERPLATE_PATH_PATTERNS)) {
    return 'boilerplate';
  }
  const base = basename(path);
  if ((WIRING_BASENAMES as readonly string[]).includes(base) || matchesAny(path, WIRING_PATH_PATTERNS)) {
    return 'wiring';
  }
  return 'core';
}
