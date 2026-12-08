import type { StorybookConfig } from "@storybook/react-vite";
import remarkGfm from "remark-gfm";

const config: StorybookConfig = {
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
  ],
  core: { disableTelemetry: true },
  // Storybook's built-in onboarding: the sidebar checklist and the guide page in the menu.
  features: { sidebarOnboardingChecklist: false, menuOnboardingChecklist: false },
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
};
export default config;
