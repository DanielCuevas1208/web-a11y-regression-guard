import { describe, it, expect } from "vitest";
import { diff } from "../src/diff.js";
import { loadBaseline } from "../src/baseline.js";
import * as path from "node:path";

const FIXTURES_DIR = path.resolve("fixtures/scans");

function load(name: string) {
  return loadBaseline(path.join(FIXTURES_DIR, name));
}

describe("diff", () => {
  describe("when current has regressions", () => {
    const baseline = load("baseline.json");
    const current = load("current-with-regressions.json");
    const result = diff(baseline, current);

    it("finds regression nodes", () => {
      expect(result.regressions.length).toBeGreaterThan(0);
    });

    it("counts regressions correctly", () => {
      expect(result.summary.newRegressions).toBe(result.regressions.length);
    });

    it("each regression has required fields", () => {
      for (const reg of result.regressions) {
        expect(reg).toHaveProperty("url");
        expect(reg).toHaveProperty("ruleId");
        expect(reg).toHaveProperty("impact");
        expect(reg).toHaveProperty("selector");
        expect(reg).toHaveProperty("html");
        expect(reg).toHaveProperty("failureSummary");
        expect(reg).toHaveProperty("help");
        expect(reg).toHaveProperty("helpUrl");
        expect(reg).toHaveProperty("isNewViolation");
      }
    });

    it("detects the new button-name violation (entirely new rule)", () => {
      const buttonRegressions = result.regressions.filter(
        (r) => r.ruleId === "button-name"
      );
      expect(buttonRegressions.length).toBe(1);
      expect(buttonRegressions[0].isNewViolation).toBe(true);
    });

    it("detects new color-contrast node on existing rule", () => {
      const contrastRegs = result.regressions.filter(
        (r) => r.ruleId === "color-contrast"
      );
      const newNodes = contrastRegs.filter((r) => !r.isNewViolation);
      expect(newNodes.length).toBe(1);
    });

    it("detects fixed issues", () => {
      expect(result.summary.fixedIssues).toBeGreaterThanOrEqual(1);
    });
  });

  describe("when current matches baseline exactly", () => {
    const baseline = load("baseline.json");
    const result = diff(baseline, baseline);

    it("reports zero regressions", () => {
      expect(result.regressions).toHaveLength(0);
      expect(result.summary.newRegressions).toBe(0);
    });

    it("reports zero fixed issues", () => {
      expect(result.summary.fixedIssues).toBe(0);
    });
  });

  describe("when current is clean (no violations)", () => {
    const baseline = load("baseline.json");
    const current = load("current-clean.json");
    const result = diff(baseline, current);

    it("reports zero regressions", () => {
      expect(result.regressions).toHaveLength(0);
    });

    it("reports fixed issues as all baseline nodes", () => {
      expect(result.summary.fixedIssues).toBeGreaterThan(0);
    });
  });

  describe("when violations shift between pages", () => {
    const baseline = load("baseline.json");
    const current = load("current-shifted.json");
    const result = diff(baseline, current);

    it("detects new nodes on page-b that were not in baseline", () => {
      const pageBRegressions = result.regressions.filter(
        (r) => r.url === "https://example.com/page-b"
      );
      expect(pageBRegressions.length).toBeGreaterThan(0);
    });

    it("detects fixed issues on page-a", () => {
      expect(result.summary.fixedIssues).toBeGreaterThan(0);
      const totalBaselineNodes = baseline.pages.reduce(
        (sum, p) => sum + p.violations.reduce((s, v) => s + v.nodes.length, 0),
        0
      );
      const totalCurrentNodes = current.pages.reduce(
        (sum, p) => sum + p.violations.reduce((s, v) => s + v.nodes.length, 0),
        0
      );
      expect(result.summary.unchanged + result.summary.fixedIssues).toBe(
        totalBaselineNodes
      );
    });
  });
});

it("distinguishes a nested target from a single descendant selector", () => {
  const before = load("baseline.json");
  before.pages[0].violations[0].nodes[0].target = ["iframe", "button"];
  const after = structuredClone(before);
  after.pages[0].violations[0].nodes[0].target = ["iframe button"];
  expect(diff(before, after).summary).toMatchObject({ newRegressions: 1, fixedIssues: 1 });
});

it("counts duplicate scan evidence only once", () => {
  const report = load("baseline.json");
  const expected = diff(report, report).summary.unchanged;
  report.pages.push(report.pages[0]);
  expect(diff(report, report).summary.unchanged).toBe(expected);
});
