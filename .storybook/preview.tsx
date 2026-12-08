/// <reference types="vite/client" />
import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import { type Decorator, definePreview } from "@storybook/react-vite";
import { useEffect } from "react";
import { definePreviewAddon } from "storybook/internal/csf";
import type { GlobalTypes } from "storybook/internal/types";
import "../src/styles/base.css";
import { bridge } from "../src/test/bridge";
import { hostileHostCss } from "../src/test/hostile";
import { CynosureTheme } from "../src/theme";
import { createTheme, type Scale } from "../src/tokens";
import { reloadOnStaleDeploy } from "./stale-deploy";

reloadOnStaleDeploy();

// Source CSS (HMR in dev). Default tokens come from the generated stylesheet (pnpm css).
import.meta.glob(["../src/foundations/**/*.css", "../src/components/**/*.css", "../src/theme/*.css"], {
  eager: true,
});

import "../dist/styles/tokens.css";

export const ACCENTS: Record<string, string | undefined> = {
  Default: undefined,
  Aperture: "#e8462e",
  Prism: "#d0612a",
  Planr: "#d4a843",
  Stepframe: "#4f7bd9",
  Nimaz: "#14b8a6",
};

function HostileHost() {
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = hostileHostCss;
    document.head.append(style);
    return () => style.remove();
  }, []);
  return null;
}

const withCynosure: Decorator = (Story, { globals, viewMode }) => {
  const accent = ACCENTS[globals.accent as string];
  const theme = createTheme({
    ...(accent ? { accent } : {}),
    scale: (globals.scale as Scale) ?? "comfortable",
  });
  return (
    <CynosureTheme theme={theme} mode={globals.mode ?? "light"} contrast={globals.contrast ?? "normal"}>
      {globals.host === "hostile" && <HostileHost />}
      <div
        style={{
          background: "var(--cy-color-bg)",
          color: "var(--cy-color-ink)",
          padding: 24,
          // Full height on a story page; natural height inside a docs page so examples stay compact.
          minHeight: viewMode === "docs" ? undefined : "100vh",
          boxSizing: "border-box",
        }}
      >
        <Story />
      </div>
    </CynosureTheme>
  );
};

type ToolbarIcon = NonNullable<NonNullable<GlobalTypes[string]["toolbar"]>["icon"]>;

const choice = (title: string, items: string[], icon: ToolbarIcon) => ({
  toolbar: { title, icon, items: items.map((value) => ({ value, title: value })), dynamicTitle: true },
});

/**
 * The Vitest run's own hooks (.storybook/vitest.setup.ts): focus the frame, park the pointer, take the screenshots.
 * Nothing in the published Storybook, where the setup file never runs. An addon listed first, not the preview's own
 * hooks: Storybook runs afterEach hooks last-registered first, so listed before the a11y addon these run after its
 * check, and the screenshots' dark themes never show to axe.
 */
const vitestRun = definePreviewAddon({
  beforeEach: () => bridge("cyBeforeEach")?.(),
  afterEach: ({ id, tags, canvasElement }) => bridge("cyAfterEach")?.({ id, tags, canvasElement }),
});

/**
 * The project annotations (CSF Next): every story file builds its meta with `preview.meta({...})` from this object,
 * so stories are typed against these addons, decorators and globals. The sidebar order lives in main.ts
 * (`storySorts`).
 */
export default definePreview({
  addons: [vitestRun, addonDocs(), addonA11y()],
  decorators: [withCynosure],
  parameters: {
    a11y: { test: "error" },
    layout: "fullscreen",
  },
  globalTypes: {
    mode: choice("Mode", ["light", "dark", "system"], "mirror"),
    contrast: choice("Contrast", ["normal", "more"], "contrast"),
    scale: choice("Scale", ["compact", "comfortable", "spacious"], "grow"),
    accent: choice("Accent", Object.keys(ACCENTS), "paintbrush"),
    host: choice("Host CSS", ["clean", "hostile"], "alert"),
  },
  initialGlobals: {
    mode: "light",
    contrast: "normal",
    scale: "comfortable",
    accent: "Default",
    host: "clean",
  },
});
