import { defineMain } from "@storybook/react-vite/node";
import remarkGfm from "remark-gfm";

export default defineMain({
  framework: { name: "@storybook/react-vite", options: {} },
  stories: ["../src/**/*.mdx", "../src/**/*.stories.tsx"],
  addons: [
    // GFM (tables, task lists) for the hand-written docs pages; plain MDX renders tables as text.
    {
      name: "@storybook/addon-docs",
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
    "@storybook/addon-a11y",
    "@storybook/addon-vitest",
    // The MCP server for coding agents at /mcp while `pnpm storybook` runs (docs/agents.md): the dev, docs and test
    // toolsets. Docs come from the component manifest below; tests run through addon-vitest and addon-a11y.
    "@storybook/addon-mcp",
  ],
  core: { disableTelemetry: true },
  features: {
    // Storybook's built-in onboarding: the sidebar checklist and the guide page in the menu.
    sidebarOnboardingChecklist: false,
    menuOnboardingChecklist: false,
    // The component manifest (manifests/components.json, docs.json) behind the MCP docs toolset, and the docgen server
    // that splits it into one file per component and docs page (services/). The build publishes both, so product
    // repositories can serve them with @storybook/mcp. Both are React defaults; set here because agents depend on them.
    componentsManifest: true,
    docgenServer: true,
  },
  staticDirs: [{ from: "../brand", to: "/brand" }],
  // Sidebar order: the component groups in the README's order (tools/component-groups.ts). Components inside a group
  // and stories inside a component keep their file order.
  storySorts: [
    {
      order: [
        "Introduction",
        "Components",
        ["Controls", "Structure", "Overlays", "Feedback and display"],
        "Foundations",
        "Contracts",
      ],
    },
  ],
});
