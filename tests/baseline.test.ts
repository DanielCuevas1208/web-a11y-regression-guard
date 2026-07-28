import { describe, it, expect } from "vitest";
import { loadBaseline, saveBaseline, isScanReport, normalizeImpact } from "../src/baseline.js";
import * as path from "node:path";
import * as fs from "node:fs";
import * as os from "node:os";

const FIXTURES_DIR = path.resolve("fixtures/scans");

describe("loadBaseline", () => {
  it("loads a valid scan report from a file path", () => {
    const report = loadBaseline(path.join(FIXTURES_DIR, "baseline.json"));
    expect(report.tool).toBe("web-a11y-regression-guard");
    expect(report.pages).toHaveLength(2);
  });

  it("loads a current scan with regressions", () => {
    const report = loadBaseline(path.join(FIXTURES_DIR, "current-with-regressions.json"));
    expect(report.pages).toHaveLength(2);
    expect(report.summary.violations).toBeGreaterThan(0);
  });

  it("loads a clean current scan", () => {
    const report = loadBaseline(path.join(FIXTURES_DIR, "current-clean.json"));
    expect(report.pages).toHaveLength(2);
  });

  it("throws when file does not exist", () => {
    expect(() => loadBaseline("/nonexistent/path.json")).toThrow("not found");
  });

  it("throws when file contains invalid JSON", () => {
    const tmpFile = path.join(os.tmpdir(), "a11y-test-invalid.json");
    fs.writeFileSync(tmpFile, "not valid json{{{", "utf-8");
    try {
      expect(() => loadBaseline(tmpFile)).toThrow("invalid JSON");
    } finally {
      fs.unlinkSync(tmpFile);
    }
  });

  it("throws when file is not a valid scan report", () => {
    const tmpFile = path.join(os.tmpdir(), "a11y-test-bad.json");
    fs.writeFileSync(tmpFile, JSON.stringify({ foo: "bar" }), "utf-8");
    try {
      expect(() => loadBaseline(tmpFile)).toThrow("not a valid scan report");
    } finally {
      fs.unlinkSync(tmpFile);
    }
  });
});

describe("saveBaseline", () => {
  it("saves a scan report to disk", () => {
    const tmpFile = path.join(os.tmpdir(), `a11y-test-save-${Date.now()}.json`);
    const report = loadBaseline(path.join(FIXTURES_DIR, "baseline.json"));

    try {
      saveBaseline(report, tmpFile);
      const reloaded = loadBaseline(tmpFile);
      expect(reloaded.tool).toBe(report.tool);
      expect(reloaded.pages.length).toBe(report.pages.length);
    } finally {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    }
  });

  it("creates intermediate directories if needed", () => {
    const tmpDir = path.join(os.tmpdir(), `a11y-nested-${Date.now()}`, "subdir");
    const tmpFile = path.join(tmpDir, "report.json");
    const report = loadBaseline(path.join(FIXTURES_DIR, "baseline.json"));

    try {
      saveBaseline(report, tmpFile);
      expect(fs.existsSync(tmpFile)).toBe(true);
    } finally {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
      if (fs.existsSync(path.dirname(tmpDir))) {
        fs.rmSync(path.dirname(tmpDir), { recursive: true, force: true });
      }
    }
  });
});

describe("isScanReport", () => {
  it("returns true for a valid scan report object", () => {
    const report = loadBaseline(path.join(FIXTURES_DIR, "baseline.json"));
    expect(isScanReport(report)).toBe(true);
  });

  it("returns false for null", () => {
    expect(isScanReport(null)).toBe(false);
  });

  it("returns false for a plain object", () => {
    expect(isScanReport({})).toBe(false);
  });

  it("returns false for an array", () => {
    expect(isScanReport([1, 2, 3])).toBe(false);
  });

  it("returns false for a string", () => {
    expect(isScanReport("hello")).toBe(false);
  });
});

describe("normalizeImpact", () => {
  it("returns valid impacts unchanged", () => {
    expect(normalizeImpact("minor")).toBe("minor");
    expect(normalizeImpact("moderate")).toBe("moderate");
    expect(normalizeImpact("serious")).toBe("serious");
    expect(normalizeImpact("critical")).toBe("critical");
  });

  it("defaults to moderate for falsy input", () => {
    expect(normalizeImpact(undefined)).toBe("moderate");
    expect(normalizeImpact(null)).toBe("moderate");
  });

  it("defaults to moderate for unknown strings", () => {
    expect(normalizeImpact("unknown")).toBe("moderate");
    expect(normalizeImpact("")).toBe("moderate");
  });
});
