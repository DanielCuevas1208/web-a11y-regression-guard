import { Command } from "commander";
import { loadBaseline, saveBaseline } from "./baseline.js";
import { diff } from "./diff.js";
import { annotate } from "./annotations.js";
import type { DiffResult } from "./types.js";

function parseArgs() {
  const program = new Command();

  program
    .name("a11y-guard")
    .description("Compare accessibility scans and flag only new regressions")
    .version("1.0.0");

  program
    .command("diff")
    .description("Diff a current scan against a stored baseline")
    .requiredOption("-b, --baseline <path>", "Path to the baseline scan JSON file")
    .requiredOption("-c, --current <path>", "Path to the current scan JSON file")
    .option("--annotate", "Output GitHub Actions workflow annotations")
    .option("--title <title>", "Title for the annotation group", "a11y-regression-guard")
    .option("--file <file>", "File path for annotations (defaults to URL)")
    .option("--error-on-regression", "Exit with code 1 if regressions are found", false)
    .action(async (opts) => {
      let exitCode = 0;

      try {
        const baseline = loadBaseline(opts.baseline);
        const current = loadBaseline(opts.current);
        const result = diff(baseline, current);

        if (opts.annotate) {
          const output = annotate(result, {
            title: opts.title,
            file: opts.file,
            mode: "warning",
          });
          process.stdout.write(output + "\n");
        } else {
          printResult(result);
        }

        if (result.regressions.length > 0 && opts.errorOnRegression) {
          exitCode = 1;
        }

        process.stdout.write(
          JSON.stringify(
            {
              regressions: result.regressions.length,
              fixed: result.fixed.length,
              summary: result.summary,
            },
            null,
            2
          ) + "\n"
        );
      } catch (err) {
        process.stderr.write(
          `::error title=a11y-guard::${err instanceof Error ? err.message : String(err)}\n`
        );
        exitCode = 1;
      }

      process.exit(exitCode);
    });

  return program;
}

function printResult(result: DiffResult): void {
  const { summary } = result;

  if (summary.newRegressions === 0) {
    process.stderr.write("OK: No accessibility regressions found.\n");
    if (summary.fixedIssues > 0) {
      process.stderr.write(`NOTE: ${summary.fixedIssues} previous issue(s) have been fixed.\n`);
    }
    return;
  }

  process.stderr.write(
    `FAIL: ${summary.newRegressions} regression(s) found across ${summary.totalNewViolations} violation rule(s).\n`
  );

  for (const reg of result.regressions) {
    process.stderr.write(
      `  [${reg.impact.toUpperCase()}] ${reg.url} - ${reg.ruleId}: ${reg.help}\n`
    );
    process.stderr.write(`        Selector: ${reg.selector}\n`);
  }

  if (summary.fixedIssues > 0) {
    process.stderr.write(`NOTE: ${summary.fixedIssues} previous issue(s) have been fixed.\n`);
  }
}

export { parseArgs };
