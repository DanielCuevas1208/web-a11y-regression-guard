import type { Page } from "playwright";
import type { AxeResults, RunOptions, ImpactValue } from "axe-core";
import type { ScanReport, PageResult, ScannerOptions, AxeViolation, AxeNode } from "./types.js";

export async function scan(
  page: Page,
  options: ScannerOptions
): Promise<ScanReport> {
  const pages: PageResult[] = [];
  const viewport = options.viewport ?? { width: 1280, height: 720 };
  const timeout = options.timeout ?? 30_000;

  for (const url of options.urls) {
    await page.setViewportSize(viewport);
    await page.goto(url, { waitUntil: "networkidle", timeout });
    await page.waitForTimeout(500);

    await ensureAxeInjected(page);

    const runOptions: RunOptions = buildRunOptions(options);
    const result = await page.evaluate(
      (opts) => {
        const axe = (window as unknown as Record<string, unknown>).axe as
          | { run: (doc: Document, opts: RunOptions) => Promise<AxeResults> }
          | undefined;
        if (!axe) throw new Error("axe-core not injected");
        return axe.run(document, opts);
      },
      runOptions as unknown as Record<string, unknown>
    );

    const violations = mapViolations(result);

    pages.push({
      url,
      violations,
      passes: result.passes?.length ?? 0,
      incomplete: result.incomplete?.length ?? 0,
      timestamp: new Date().toISOString(),
    });
  }

  return {
    tool: "web-a11y-regression-guard",
    version: "1.0.0",
    scannedAt: new Date().toISOString(),
    pages,
    summary: aggregateSummary(pages),
  };
}

export async function injectAxe(page: Page): Promise<void> {
  await ensureAxeInjected(page);
}

async function ensureAxeInjected(page: Page): Promise<void> {
  const injected = await page.evaluate(() => {
    return typeof (window as unknown as Record<string, unknown>).axe !== "undefined";
  });

  if (!injected) {
    await page.addScriptTag({
      path: require.resolve("axe-core/axe.min.js"),
    });
  }
}

function buildRunOptions(options: ScannerOptions): RunOptions {
  const opts: RunOptions = {};

  if (options.tags && options.tags.length > 0) {
    opts.runOnly = { type: "tag", values: options.tags };
  }

  if (options.excludeRules && options.excludeRules.length > 0) {
    opts.rules = {};
    for (const rule of options.excludeRules) {
      (opts.rules as Record<string, unknown>)[rule] = { enabled: false };
    }
  }

  return opts;
}

function mapViolations(result: AxeResults): AxeViolation[] {
  return (result.violations ?? []).map((v) => ({
    id: v.id,
    impact: (v.impact ?? "moderate") as AxeViolation["impact"],
    description: v.description,
    help: v.help,
    helpUrl: v.helpUrl,
    tags: v.tags ?? [],
    nodes: (v.nodes ?? []).map((n) => ({
      html: n.html,
      target: (n.target as string[]) ?? [],
      failureSummary: n.failureSummary ?? "",
      impact: n.impact as AxeViolation["impact"] | undefined,
      any: n.any as unknown[],
      all: n.all as unknown[],
      none: n.none as unknown[],
    })),
  }));
}

function aggregateSummary(
  pages: PageResult[]
): ScanReport["summary"] {
  let total = 0;
  let violations = 0;
  let passes = 0;
  let incomplete = 0;

  for (const page of pages) {
    total += 1;
    violations += page.violations.reduce((s, v) => s + v.nodes.length, 0);
    passes += page.passes;
    incomplete += page.incomplete;
  }

  return { total, violations, passes, incomplete };
}
