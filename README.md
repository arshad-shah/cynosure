<p align="center"><img src="brand/cynosure-lockup.svg" alt="Cynosure" width="260"></p>

# Cynosure

One small, themeable, accessible UI system, used by all my projects: browser extensions, web apps and sites. Same feel and layout everywhere; each project sets its accent, its scale and any token it needs.

- **Tiny and tree-shaken**: one module per component and icon, and one small runtime dependency ([Detent](https://github.com/arshad-shah/detent), for dragging).
- **Looks identical anywhere**: pages, iframes, extension popups and shadow roots; host CSS can't break it.
- **Every property is a token**: `createTheme({ accent, scale, radius, font, tokens, components })`.
- **Icons**: 601 Facet stroke icons in 25 categories (softened-square geometry, built-in micro-animations), 99 official brand marks, and `iconToSvg` for pages without React.
- **One prop vocabulary**: `size`, `tone`, `variant`, `color` on every component, so control is consistent.
- **Tested in real browsers**: every story is a behavioural, accessibility and touch test on Chromium, Firefox and WebKit.

```bash
pnpm add @arshad-shah/cynosure
```

```tsx
import "@arshad-shah/cynosure/styles.css";
import { Button, CynosureTheme, createTheme } from "@arshad-shah/cynosure";
import { download } from "@arshad-shah/cynosure/icons";

const theme = createTheme({ accent: "#e8462e", scale: "compact" });

export const App = () => (
  <CynosureTheme theme={theme} mode="system">
    <Button variant="solid" tone="accent" icon={download}>
      Export
    </Button>
  </CynosureTheme>
);
```

**Documentation:** https://docs.arshadshah.com/cynosure/ (every component with live examples, its props and its keyboard behaviour).

## Docs

| Read this                                                      | For                                                                |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| [Theming](docs/theming.md)                                     | Accent, scale, radius, fonts, light and dark, per-component tokens |
| [Icons](docs/icons.md)                                         | Facet icons, brand marks and how brands allow them to be used      |
| [Accessibility](docs/accessibility.md)                         | What every component guarantees, and how it is tested              |
| [Without React](docs/without-react.md)                         | Tokens and icons in Astro pages, static sites and plain TypeScript |
| [Code editors](docs/code-editors.md)                           | Code colours for CodeMirror, Monaco, Shiki, Prism and highlight.js |
| [Build adapters](docs/adapters.md)                             | The Vite and Astro adapters and shadow roots (`styles.inline`)     |
| [Coding agents](docs/coding-agents.md)                         | Cynosure's Storybook as an MCP server for coding agents            |
| [Migrating a product](docs/migration.md)                       | The order of work to move a product onto Cynosure                  |
| [Architecture](docs/architecture.md)                           | How the package is put together                                    |
| [Conventions](docs/conventions.md), [Testing](docs/testing.md) | The rules `pnpm check` enforces, and how components are tested     |
| [Release](docs/release.md)                                     | How versions are published to npm                                  |
| [AGENTS.md](AGENTS.md)                                         | Rules for anyone (person or agent) changing Cynosure               |

## Components

- **Foundations:** ButtonBase, LinkBase, InputBase, FileInputBase, TextAreaBase, ChoiceBase, HiddenValue, LiveRegion (hidden announcements), DialogBase, FrameBase (sandboxed `<iframe>`), VideoBase (`<video>` for a MediaStream), Icon (Facet icons and brand marks); hooks `useRovingFocus`, `useDismiss`, `useDrag` (pointer dragging through Detent), `useControllableState`.
- **Controls:** Button, IconButton, CopyButton, Link, TextField, NumberField, SearchField, TextArea, Select, Combobox, TagInput, Checkbox, Switch, RadioGroup, SegmentedControl, Slider, DateField, TimeField, Checklist, Pagination, ColorField, ColorSwatches, KeyValueEditor, FileDrop, PathField, SignaturePad, SelectionFrame, CompareSlider, ThemeToggle, Choice, OptionList, HotkeyField, SortButton, RowActions, Rating, BitField, CameraView, XYPad.
- **Structure:** AppShell (`useAppShell`), TitleBar, StatusBar, Container, PageHeader, Stack, Inline, Grid, ScrollArea, Divider, AspectRatio, Breadcrumbs, SideNav, SplitPane, Card, Toolbar, Tabs, Disclosure, Accordion, Tree, SortableList, VirtualList, Calendar, DocumentViewport, PanZoomCanvas, ZoomControls, Section, SiteHeader, SiteFooter, SkipLink, ListRow (`ListRows`), OverlayFrame, VisuallyHidden, Form, CanvasStage.
- **Overlays:** Tooltip, HoverCard, Popover, FloatingToolbar (`DockedToolbar`), Menu, Menubar, ContextMenu, Dialog, ProgressOverlay, Sheet, CommandPalette (`useHotkey`), Toast (`Toaster`, `useToast`), FloatingPanel.
- **Feedback and display:** Notice, EmptyState, ErrorBoundary, ProgressBar, Steps, LoadingDots, Skeleton, DescriptionList, Stat, List, Table, Text, Heading, Prose, Avatar (`AvatarGroup`), IconTile, Image, CodeBlock, Announcer (`useAnnounce`), Badge, Kbd, Field, DataGrid, HighlightedText, ChatMessage, QRCode, DeviceFrame, ColorSample, HtmlPreview. **Theme:** CynosureTheme, useColorMode, themeInitScript, createTheme.
- **Build:** optional Vite and Astro adapters (`@arshad-shah/cynosure/vite`, `@arshad-shah/cynosure/astro`), React-free tokens (`@arshad-shah/cynosure/tokens`) and self-hosted Hanken Grotesk (`fonts/hanken.css`).

> Status: pre-release (`0.x`), developed on feature branches into `main`. Releases publish to npm from `main` through GitHub Actions (see [Release](docs/release.md)).
