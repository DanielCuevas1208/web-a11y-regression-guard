import type {
  ScanReport,
  AxeViolation,
  AxeNode,
  PageResult,
  Regression,
  NodeKey,
  DiffResult,
} from "./types.js";
import { normalizeImpact } from "./baseline.js";

export function diff(
  baseline: ScanReport,
  current: ScanReport
): DiffResult {
  const baselineMap = buildNodeMap(baseline);
  const currentMap = buildNodeMap(current);

  const regressions: Regression[] = [];
  const fixed: NodeKey[] = [];

  for (const [key, curNode] of currentMap) {
    const bazNode = baselineMap.get(key);
    if (!bazNode) {
      const { url, ruleId } = parseKey(key);
      const violation = findViolation(current, url, ruleId)!;
      regressions.push({
        url,
        ruleId,
        impact: normalizeImpact(curNode.impact ?? violation.impact),
        description: violation.description,
        help: violation.help,
        helpUrl: violation.helpUrl,
        selector: curNode.target.join(" "),
        html: curNode.html,
        failureSummary: curNode.failureSummary,
        isNewViolation: !baselineHasRule(baseline, url, ruleId),
      });
    }
  }

  const regressionViolations = new Set<string>();
  for (const r of regressions) {
    regressionViolations.add(`${r.url}::${r.ruleId}`);
  }

  for (const [key, bazNode] of baselineMap) {
    if (!currentMap.has(key)) {
      const { url, ruleId } = parseKey(key);
      fixed.push({ url, ruleId, selector: bazNode.target.join(" ") });
    }
  }

  const allCurrentNodes = countNodes(current);
  const allBaselineNodes = countNodes(baseline);
  const unchanged = allBaselineNodes - fixed.length;

  return {
    regressions,
    fixed,
    summary: {
      newRegressions: regressions.length,
      fixedIssues: fixed.length,
      totalNewViolations: regressionViolations.size,
      unchanged,
    },
  };
}

function buildNodeMap(report: ScanReport): Map<string, AxeNode> {
  const map = new Map<string, AxeNode>();
  for (const page of report.pages) {
    for (const violation of page.violations) {
      for (const node of violation.nodes) {
        const key = makeKey(page.url, violation.id, node);
        map.set(key, node);
      }
    }
  }
  return map;
}

function makeKey(url: string, ruleId: string, node: AxeNode): string {
  const target = node.target.join(" ");
  return `${url}|||${ruleId}|||${target}`;
}

function parseKey(key: string): { url: string; ruleId: string } {
  const [url, ruleId] = key.split("|||");
  return { url, ruleId };
}

function findViolation(
  report: ScanReport,
  url: string,
  ruleId: string
): AxeViolation | undefined {
  for (const page of report.pages) {
    if (page.url !== url) continue;
    for (const v of page.violations) {
      if (v.id === ruleId) return v;
    }
  }
  return undefined;
}

function baselineHasRule(
  baseline: ScanReport,
  url: string,
  ruleId: string
): boolean {
  for (const page of baseline.pages) {
    if (page.url !== url) continue;
    return page.violations.some((v) => v.id === ruleId);
  }
  return false;
}

function countNodes(report: ScanReport): number {
  let count = 0;
  for (const page of report.pages) {
    for (const v of page.violations) {
      count += v.nodes.length;
    }
  }
  return count;
}
