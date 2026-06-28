import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SmartDiffViewer } from "./SmartDiffViewer";
import prReviewMessages from "../../../messages/en/prReview.json";
import shellMessages from "../../../messages/en/shell.json";

afterEach(cleanup);

function renderViewer() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (String(url).includes("/smart-diff")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            groups: [
              {
                role: "core",
                files: [
                  { path: "src/middleware/ratelimit.ts", additions: 84, deletions: 0, finding_lines: [] },
                ],
              },
              {
                role: "boilerplate",
                files: [
                  { path: "package-lock.json", additions: 92, deletions: 24, finding_lines: [] },
                ],
              },
            ],
            split_suggestion: { too_big: false, total_lines: 176, proposed_splits: [] },
          }),
        };
      }
      throw new Error(`unexpected fetch: ${url}`);
    }),
  );

  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="en" messages={{ prReview: prReviewMessages, shell: shellMessages }}>
        <div data-theme="dark">
          <SmartDiffViewer
            prId="pr-1"
            files={[
              { path: "src/middleware/ratelimit.ts", additions: 84, deletions: 0, patch: "@@ -0,0 +1,1 @@\n+limit();" },
              { path: "package-lock.json", additions: 92, deletions: 24, patch: null },
            ]}
            findings={[]}
          />
        </div>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe("SmartDiffViewer", () => {
  it("renders role groups and collapses boilerplate by default", async () => {
    renderViewer();
    expect(await screen.findByText("Core logic")).toBeInTheDocument();
    expect(screen.getByText("src/middleware/ratelimit.ts")).toBeInTheDocument();
    expect(screen.getByText("limit();")).toBeInTheDocument();
    expect(screen.queryByText("package-lock.json")).not.toBeInTheDocument();
  });
});
