/**
 * Keeps the CSS budgets in `.size-limit.json` honest; `pnpm size` runs it before size-limit, after a build.
 *
 * A component's JS budget (`"<Name>"`) imports it from `dist/index.js`, so the bundler follows every import and counts
 * what an app really pays. CSS has no imports to follow: a component's stylesheets are listed in
 * `dist/styles/manifest.json` (its own, plus those of every component it renders). Each `"<Name> CSS"` budget must list
 * exactly the manifest's files for the names its JS budget imports; when a component starts or stops rendering another,
 * this fails and prints the list to paste.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

interface Check {
  name: string;
  path?: string | string[];
  import?: Record<string, string>;
}

/** Every `"<Name> CSS"` budget whose files differ from the manifest's, with the files it should list. */
export function staleCssBudgets(
  checks: Check[],
  manifest: Record<string, string[]>,
): { name: string; expected: string[] }[] {
  const stale: { name: string; expected: string[] }[] = [];
  for (const check of checks) {
    if (!check.name.endsWith(" CSS")) continue;
    const js = checks.find((c) => c.name === check.name.slice(0, -" CSS".length));
    const spec = js?.import?.["dist/index.js"];
    if (!spec) throw new Error(`"${check.name}" has no JS budget importing from dist/index.js beside it`);
    const names = spec
      .replace(/[{}]/g, "")
      .split(",")
      .map((n) => n.trim());
    const expected = [...new Set(names.flatMap((n) => manifest[n] ?? []))].map((f) => `dist/styles/${f}`);
    const actual = [check.path ?? []].flat();
    const same = expected.length === actual.length && expected.every((f) => actual.includes(f));
    if (!same) stale.push({ name: check.name, expected });
  }
  return stale;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checks = JSON.parse(readFileSync(".size-limit.json", "utf8")) as Check[];
  const manifest = JSON.parse(readFileSync("dist/styles/manifest.json", "utf8")) as Record<string, string[]>;
  const stale = staleCssBudgets(checks, manifest);
  for (const { name, expected } of stale)
    console.error(`✖ "${name}" in .size-limit.json should list: ${JSON.stringify(expected)}`);
  if (stale.length) process.exit(1);
  console.log("✔ Every CSS budget lists its component's stylesheets (dist/styles/manifest.json).");
}
