import * as fs from "node:fs";
import * as path from "node:path";
import type { ScanReport } from "./types.js";

export function loadBaseline(filePath: string): ScanReport {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Baseline file not found: ${resolved}`);
  }
  const raw = fs.readFileSync(resolved, "utf-8");
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Baseline file contains invalid JSON: ${resolved}`);
  }
  if (!isScanReport(data)) {
    throw new Error(`Baseline file is not a valid scan report: ${resolved}`);
  }
  return data;
}

export function saveBaseline(report: ScanReport, filePath: string): void {
  const resolved = path.resolve(filePath);
  const dir = path.dirname(resolved);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(resolved, JSON.stringify(report, null, 2), "utf-8");
}

export function isScanReport(value: unknown): value is ScanReport {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.tool === "string" &&
    typeof r.version === "string" &&
    typeof r.scannedAt === "string" &&
    Array.isArray(r.pages) &&
    typeof r.summary === "object" &&
    r.summary !== null
  );
}

export function normalizeImpact(impact?: string | null): "minor" | "moderate" | "serious" | "critical" {
  if (impact === "minor" || impact === "moderate" || impact === "serious" || impact === "critical") {
    return impact;
  }
  return "moderate";
}
