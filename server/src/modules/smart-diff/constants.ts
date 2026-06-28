import type { SmartDiffRole } from '@devdigest/shared';

/** PR is "too big" when changed lines exceed this threshold. */
export const SPLIT_TOO_BIG_LINE_THRESHOLD = 400;

/** PR is "too big" when file count exceeds this threshold. */
export const SPLIT_TOO_BIG_FILE_THRESHOLD = 12;

/** Lock / dependency-resolution manifests — always boilerplate. */
export const LOCK_FILE_BASENAMES = [
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lockb',
  'Gemfile.lock',
  'Cargo.lock',
  'poetry.lock',
  'composer.lock',
  'go.sum',
  'npm-shrinkwrap.json',
] as const;

/** Path substrings / suffixes that mark generated or mechanical churn. */
export const BOILERPLATE_PATH_PATTERNS: RegExp[] = [
  /(^|\/)dist\//,
  /(^|\/)build\//,
  /(^|\/)coverage\//,
  /(^|\/)__generated__\//,
  /(^|\/)__snapshots__\//,
  /\.snap$/,
  /\.min\.(js|css)$/,
  /\.map$/,
  /(^|\/)vendor\//,
];

/** Basenames treated as wiring (configs, entrypoints, package manifest). */
export const WIRING_BASENAMES = [
  'package.json',
  'tsconfig.json',
  'jsconfig.json',
  'server.ts',
  'server.js',
  'app.ts',
  'app.js',
  'main.ts',
  'main.js',
] as const;

/** Path patterns for wiring (configs, barrel indexes, env templates). */
export const WIRING_PATH_PATTERNS: RegExp[] = [
  /(^|\/)config\.(ts|js|mjs|cjs)$/,
  /(^|\/)settings\.(ts|js|mjs|cjs)$/,
  /\.config\.(ts|js|mjs|cjs)$/,
  /(^|\/)index\.(ts|js|mjs|cjs)$/,
  /\.env\.example$/,
  /(^|\/)routes\.(ts|js)$/,
];

/** Display order for SmartDiff groups in the API response. */
export const ROLE_ORDER: SmartDiffRole[] = ['core', 'wiring', 'boilerplate'];
