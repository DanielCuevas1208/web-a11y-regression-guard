import { describe, it, expect } from "vitest";
import { annotate, summaryText, githubCommand } from "../src/annotations.js";
import { diff } from "../src/diff.js";
import { loadBaseline } from "../src/baseline.js";
import * as path from "node:path";

const FIXTURES_DIR = path.resolve("fixtures/scans");

function load(name: string) {
  return loadBaseline(path.join(FIXTURES_DIR, name));
}

describe("annotate", () => {
  const baseline = load("baseline.json");
  const currentRegressed = load("current-with-regressions.json");
  const clean = load("current-clean.json");

  it("outputs GitHub annotation commands when regressions exist", () => {
    const result = diff(baseline, currentRegressed);
    const output = annotate(result);

    expect(output).toContain("::");
    expect(output).toContain("title=");
    expect(output).toContain("Accessibility Regression Guard");
  });

  it("includes ::warning commands for serious regressions", () => {
    const result = diff(baseline, currentRegressed);
    const output = annotate(result, { mode: "warning" });
    const contrastLines = output
      .split("\n")
      .filter((l) => l.includes("color-contrast"));
    expect(contrastLines.length).toBeGreaterThan(0);
  });

  it("outputs ::notice when no regressions exist", () => {
    const result = diff(baseline, clean);
    const output = annotate(result);
    expect(output).toContain("::notice");
    expect(output).toContain("No new accessibility regressions");
  });

  it("supports custom title", () => {
    const result = diff(baseline, currentRegressed);
    const output = annotate(result, { title: "Custom CI Check" });
    expect(output).toContain("Custom CI Check");
  });

  it("supports file parameter", () => {
    const result = diff(baseline, currentRegressed);
    const output = annotate(result, { file: "src/App.tsx" });
    expect(output).toContain("file=src/App.tsx");
  });
});

describe("summaryText", () => {
  it("returns clean message when no regressions", () => {
    const result = diff(load("baseline.json"), load("current-clean.json"));
    const text = summaryText(result);
    expect(text).toContain("clean");
  });

  it("returns regression count when regressions exist", () => {
    const result = diff(load("baseline.json"), load("current-with-regressions.json"));
    const text = summaryText(result);
    expect(text).toContain(String(result.summary.newRegressions));
  });

  it("mentions fixed issues when present", () => {
    const result = diff(load("baseline.json"), load("current-with-regressions.json"));
    if (result.summary.fixedIssues > 0) {
      const text = summaryText(result);
      expect(text).toContain("resolved");
    }
  });
});

describe("githubCommand", () => {
  it("formats a valid GitHub workflow command", () => {
    const cmd = githubCommand(
      "error",
      { file: "test.ts", line: "42" },
      "Something went wrong"
    );
    expect(cmd).toBe(
      "::error file=test.ts,line=42::Something went wrong"
    );
  });

  it("handles multiple parameters", () => {
    const cmd = githubCommand(
      "warning",
      { file: "app.js", line: "10", col: "5" },
      "Warning message"
    );
    expect(cmd).toContain("file=app.js");
    expect(cmd).toContain("line=10");
    expect(cmd).toContain("col=5");
    expect(cmd).toContain("Warning message");
  });
});
