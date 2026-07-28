export { loadBaseline, saveBaseline } from "./baseline.js";
export { diff } from "./diff.js";
export { annotate, summaryText, githubCommand } from "./annotations.js";
export { scan, injectAxe } from "./scanner.js";
export type {
  ScanReport,
  PageResult,
  AxeViolation,
  AxeNode,
  Regression,
  NodeKey,
  DiffResult,
  DiffSummary,
  Impact,
  ScannerOptions,
  AnnotateOptions,
} from "./types.js";
