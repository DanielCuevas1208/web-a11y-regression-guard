export type Impact = "minor" | "moderate" | "serious" | "critical";

export interface AxeNode {
  html: string;
  target: string[];
  failureSummary: string;
  impact?: string;
  any?: unknown[];
  all?: unknown[];
  none?: unknown[];
}

export interface AxeViolation {
  id: string;
  impact?: Impact;
  description: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: AxeNode[];
}

export interface PageResult {
  url: string;
  violations: AxeViolation[];
  passes: number;
  incomplete: number;
  timestamp: string;
}

export interface ScanReport {
  tool: string;
  version: string;
  scannedAt: string;
  pages: PageResult[];
  summary: ScanSummary;
}

export interface ScanSummary {
  total: number;
  violations: number;
  passes: number;
  incomplete: number;
}

export interface NodeKey {
  url: string;
  ruleId: string;
  selector: string;
}

export interface Regression {
  url: string;
  ruleId: string;
  impact: Impact;
  description: string;
  help: string;
  helpUrl: string;
  selector: string;
  html: string;
  failureSummary: string;
  isNewViolation: boolean;
}

export interface DiffResult {
  regressions: Regression[];
  fixed: NodeKey[];
  summary: DiffSummary;
}

export interface DiffSummary {
  newRegressions: number;
  fixedIssues: number;
  totalNewViolations: number;
  unchanged: number;
}

export interface AnnotateOptions {
  title?: string;
  file?: string;
  mode?: "warning" | "error";
}

export interface ScannerOptions {
  urls: string[];
  timeout?: number;
  viewport?: { width: number; height: number };
  tags?: string[];
  excludeRules?: string[];
}
