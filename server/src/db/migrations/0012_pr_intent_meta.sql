ALTER TABLE "pr_intent" ADD COLUMN IF NOT EXISTS "risk_areas" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "pr_intent" ADD COLUMN IF NOT EXISTS "head_sha" text;
ALTER TABLE "pr_intent" ADD COLUMN IF NOT EXISTS "computed_at" timestamptz;
