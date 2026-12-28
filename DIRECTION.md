# Web Accessibility Regression Guard development plan

Make a CI failure actionable without hiding coverage gaps or confusing selector movement with a fix.

**Design reference** · [axe-core](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md)

These are proposed milestones. Each stage includes a check that demonstrates the result.

## Next · Coverage contract

Show which routes were scanned, skipped or failed in both builds before reporting fixes.

**Acceptance check** · Omitting a route must mark it unverified. A completed clean scan must count prior findings as fixed.

## Then · Baseline review

Attach an owner, reason and expiry to each accepted exception and render a compact PR summary.

**Acceptance check** · Test an expired exception and a nested target. Redact page content in annotations by default.

[Back to the README](README.md)
