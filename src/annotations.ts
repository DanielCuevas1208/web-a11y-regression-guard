import type { DiffResult, Regression, AnnotateOptions } from "./types.js";

const SEVERITY_MAP: Record<string, string> = {
  minor: "notice",
  moderate: "warning",
  serious: "warning",
  critical: "error",
};

export function annotate(result: DiffResult, options: AnnotateOptions = {}): string {
  const { title = "Accessibility Regression Guard", file, mode = "error" } = options;
  const lines: string[] = [];

  if (result.regressions.length === 0) {
    lines.push(`::notice title=${escapeProperty(title)}::No new accessibility regressions found.`);
    return lines.join("\n");
  }

  lines.push(
    `::${mode} title=${escapeProperty(title)}::` +
    `Found ${result.regressions.length} accessibility regression(s).`
  );

  for (const reg of result.regressions) {
    const annotation = buildAnnotation(reg, file);
    lines.push(annotation);
  }

  return lines.join("\n");
}

export function summaryText(result: DiffResult): string {
  const { summary } = result;
  if (summary.newRegressions === 0) {
    return "No accessibility regressions found. The current build is clean.";
  }

  const parts: string[] = [];
  parts.push(`Found ${summary.newRegressions} regression node(s)`);
  parts.push(`across ${summary.totalNewViolations} distinct violation rule(s).`);
  if (summary.fixedIssues > 0) {
    parts.push(`${summary.fixedIssues} previous issue(s) have been resolved.`);
  }

  return parts.join(" ");
}

export function githubCommand(command: string, parameters: Record<string, string>, message: string): string {
  const paramStr = Object.entries(parameters)
    .map(([k, v]) => `${k}=${v}`)
    .join(",");
  return `::${command} ${paramStr}::${message}`;
}

function buildAnnotation(reg: Regression, file?: string): string {
  const severity = SEVERITY_MAP[reg.impact] ?? "warning";
  const fileRef = file ?? reg.url;
  const title = `${reg.ruleId} [${reg.impact}]: ${reg.description}`;
  const kind = reg.isNewViolation ? "new violation" : "new occurrence";

  const message = [
    `${title}`,
    `Rule: ${reg.help}`,
    `Selector: ${reg.selector}`,
    `Type: ${kind}`,
    `Details: ${reg.failureSummary}`.slice(0, 300),
    `Help: ${reg.helpUrl}`,
  ].join("\\n");

  return `::${severity} file=${escapeProperty(fileRef)},title=${escapeProperty(title)}::${message}`;
}

function escapeProperty(value: string): string {
  return value.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
}
