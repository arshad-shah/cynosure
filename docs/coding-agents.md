# Coding agents

Cynosure's Storybook is also an [MCP](https://modelcontextprotocol.io) server, so a coding agent (Claude Code, Cursor, Copilot…) can look up components, their props and their stories instead of guessing them, and, inside this repository, run the story tests. Two ways in:

- **Working on Cynosure:** the running workbench serves the full server (docs, stories and tests).
- **Working on a product that uses Cynosure:** serve the docs tools from the manifests the published Storybook ships.

## In this repository

`pnpm storybook` starts the workbench with `@storybook/addon-mcp`, which serves MCP at <http://localhost:6006/mcp>. The repository's `.mcp.json` registers it as `storybook`, so Claude Code opened here uses it while the workbench runs (approve the project server the first time Claude Code asks). Opening <http://localhost:6006/mcp> in a browser shows which toolsets are on.

| Toolset | Tool                        | What it does                                                                                                               |
| ------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| docs    | `docs-list`                 | Every component and docs page, with the ids the other tools take                                                           |
| docs    | `docs-show`                 | One component (`components-controls-button`) or docs page: description, props with their types and defaults, stories, docs |
| docs    | `docs-show-story`           | One story's code (`components-controls-button--with-icons`), as usage                                                      |
| dev     | `stories-preview`           | Links to stories in the running Storybook                                                                                  |
| dev     | `stories-changed`           | Stories that are new or changed in the working tree                                                                        |
| dev     | `stories-find-by-component` | The stories that render a component's source file                                                                          |
| dev     | `review-create`             | A review page in the workbench with the stories a change affects                                                           |
| test    | `test-run`                  | Runs story tests (`files`, `stories` or `changed: true`) with the accessibility check, and reports failures                |

The docs tools read the component manifest (`features.componentsManifest` in `.storybook/main.ts`); the test tool runs through `@storybook/addon-vitest` and `@storybook/addon-a11y`.

`test-run`, like the test button in Storybook's sidebar, runs Vitest's `storybook` project (`vitest.config.ts`): Chromium, one file at a time, without the `touch` stories, which need the touch project's emulation. It is for quick checks while working; `pnpm test:stories` remains the gate (three engines, the touch project, the serial project).

Agents still follow the repository's rules (`AGENTS.md`, `docs/conventions.md`): new components come from `pnpm cy new component`, and stories are CSF Next with behavioural play tests (`docs/testing.md`).

## In a product repository

Every build of Cynosure's Storybook publishes its component manifest beside it, at <https://docs.arshadshah.com/cynosure/storybook/manifests/components.json> and `docs.json`, with one file per component and docs page under `storybook/services/`. `@storybook/mcp` turns those into the same three docs tools (`docs-list`, `docs-show`, `docs-show-story`), so an agent in a product writes `<Button variant="soft" tone="danger">` from Cynosure's real props instead of inventing them.

`@storybook/mcp` is a library, not a command: it has no CLI, so the product runs a few lines of its own. Add it as a dev dependency and save this as `tools/cynosure-mcp.mjs`:

```sh
pnpm add -D @storybook/mcp
```

```js
// Cynosure's component docs for coding agents: docs-list, docs-show and docs-show-story over the manifests of the
// published Cynosure Storybook. Run: node tools/cynosure-mcp.mjs
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createStorybookMcpHandler } from "@storybook/mcp";

// A Storybook's root, holding manifests/ and services/: the published one, or a local build (a directory).
const SOURCE = process.env.CYNOSURE_STORYBOOK ?? "https://docs.arshadshah.com/cynosure/storybook/";
const PORT = Number(process.env.CYNOSURE_MCP_PORT ?? 6010);

const remote = /^https?:\/\//.test(SOURCE);
const base = remote ? new URL(SOURCE.endsWith("/") ? SOURCE : `${SOURCE}/`) : SOURCE;

const mcp = await createStorybookMcpHandler({
  // `path` is "./manifests/components.json", "./services/core/docgen/<id>.json" and so on.
  manifestProvider: async (_request, path) => {
    if (!remote) return readFile(new URL(path, `file://${base.replace(/\/?$/, "/")}`), "utf8");
    const response = await fetch(new URL(path, base));
    if (!response.ok) throw new Error(`${response.status} for ${path}`);
    return response.text();
  },
});

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  if (url.pathname !== "/mcp") return res.writeHead(404).end();
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const response = await mcp(
    new Request(url, {
      method: req.method,
      headers: req.headers,
      ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
    }),
  );
  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (response.body) for await (const chunk of response.body) res.write(chunk);
  res.end();
}).listen(PORT, "127.0.0.1", () => console.log(`Cynosure MCP: http://127.0.0.1:${PORT}/mcp (${SOURCE})`));
```

Then register it in the product's `.mcp.json`, and start it (`node tools/cynosure-mcp.mjs`, for example beside the product's dev server) before the agent needs it:

```json
{
  "mcpServers": {
    "cynosure": { "type": "http", "url": "http://127.0.0.1:6010/mcp" }
  }
}
```

- **Which version:** the published Storybook follows the latest release of `@arshad-shah/cynosure`. A product pinned to an older version can point `CYNOSURE_STORYBOOK` at a Storybook built from that tag (`pnpm build-storybook` in a Cynosure checkout writes `storybook-static/`, a directory the script reads as it is).
- **Check it:** `curl -X POST http://127.0.0.1:6010/mcp -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'` lists the three tools.

## The Storybook plugin for Claude Code

Storybook's own Claude Code plugin adds Storybook's skills (looking up component docs, writing and testing stories) to every project. It is experimental and not yet in Claude's marketplace, so add Storybook's marketplace first:

```sh
claude plugin marketplace add storybookjs/storybook --scope user
claude plugin install storybook@storybook --scope user
claude plugin list
```

`claude plugin list` shows `storybook@storybook` enabled. The plugin brings skills, not a server: the MCP servers are the ones above. In this repository its skills come second to the repository's own rules and recipes.
