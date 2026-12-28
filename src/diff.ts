import type {
  ScanReport,
  AxeViolation,
  AxeNode,
  Regression,
  NodeKey,
  DiffResult,
} from "./types.js";
import { normalizeImpact } from "./baseline.js";

export function diff(
  baseline: ScanReport,
  current: ScanReport
): DiffResult {
  const { nodes: baselineMap, rules } = buildNodeMap(baseline);
  const { nodes: currentMap } = buildNodeMap(current);

  const regressions: Regression[] = [];
  const fixed: NodeKey[] = [];

  for (const [key, { url, violation, node: curNode }] of currentMap) {
    if (!baselineMap.has(key)) {
      const ruleId = violation.id;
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
        isNewViolation: !rules.has(JSON.stringify([url, ruleId])),
      });
    }
  }

  const regressionViolations = new Set<string>();
  for (const r of regressions) {
    regressionViolations.add(JSON.stringify([r.url, r.ruleId]));
  }

  for (const [key, { url, violation, node }] of baselineMap) {
    if (!currentMap.has(key)) {
      fixed.push({ url, ruleId: violation.id, selector: node.target.join(" ") });
    }
  }

  const unchanged = baselineMap.size - fixed.length;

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

interface Evidence {
  url: string;
  violation: AxeViolation;
  node: AxeNode;
}

function buildNodeMap(report: ScanReport) {
  const nodes = new Map<string, Evidence>();
  const rules = new Set<string>();
  for (const { url, violations } of report.pages) {
    for (const violation of violations) {
      rules.add(JSON.stringify([url, violation.id]));
      for (const node of violation.nodes) {
        // Keep selector boundaries intact, even when a selector contains spaces.
        const key = JSON.stringify([url, violation.id, node.target]);
        nodes.set(key, { url, violation, node });
      }
    }
  }
  return { nodes, rules };
}
