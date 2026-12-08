// PostToolUse hook (Edit, Write): formats the file an agent just wrote with Biome, the repository's formatter, so a
// session never leaves formatting for the pre-commit hook to reject. Silent, and never blocks: any failure exits 0.
import { execFileSync } from "node:child_process";
import { relative, resolve } from "node:path";

const FORMATTED = /\.(ts|tsx|js|mjs|cjs|json|jsonc|css|md)$/;

let input = "";
for await (const chunk of process.stdin) input += chunk;

try {
  const file = JSON.parse(input)?.tool_input?.file_path;
  const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const rel = file ? relative(root, resolve(file)) : "";
  // Only files inside this checkout (not another worktree or the scratchpad) that Biome formats.
  if (rel && !rel.startsWith("..") && !rel.startsWith(".claude/worktrees") && FORMATTED.test(rel)) {
    execFileSync("pnpm", ["exec", "biome", "format", "--write", "--no-errors-on-unmatched", rel], {
      cwd: root,
      stdio: "ignore",
      timeout: 20_000,
    });
  }
} catch {
  // Formatting is a convenience; lint and the pre-commit hook still catch anything left.
}
