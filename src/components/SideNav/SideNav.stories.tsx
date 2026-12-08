import { type CSSProperties, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import preview from "../../../.storybook/preview";
import { archive } from "../../icons/archive.js";
import { bell } from "../../icons/bell.js";
import { database } from "../../icons/database.js";
import { home } from "../../icons/home.js";
import { inbox } from "../../icons/inbox.js";
import { plus } from "../../icons/plus.js";
import { puzzle } from "../../icons/puzzle.js";
import { search } from "../../icons/search.js";
import { settings } from "../../icons/settings.js";
import { star } from "../../icons/star.js";
import { users } from "../../icons/users.js";
import { contrast } from "../../test/color.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { focusWithTab, pressKey } from "../../test/keys.js";
import { shownFully } from "../../test/settle.js";
import { CynosureTheme } from "../../theme/CynosureTheme.js";
import { Badge } from "../Badge/Badge.js";
import { Button } from "../Button/Button.js";
import { Menu } from "../Menu/Menu.js";
import { Stack } from "../Stack/Stack.js";
import { ThemeToggle } from "../ThemeToggle/ThemeToggle.js";
import { type NavEntry, SideNav } from "./SideNav.js";

const ITEMS: NavEntry[] = [
  { id: "home", label: "Home", href: "#home", icon: home },
  { id: "inbox", label: "Inbox", href: "#inbox", icon: inbox, badge: <Badge tone="accent">3</Badge> },
  {
    label: "Workspace",
    items: [
      { id: "starred", label: "Starred", href: "#starred", icon: star },
      {
        id: "team",
        label: "Team",
        icon: users,
        items: [
          { id: "members", label: "Members", href: "#members" },
          { id: "billing", label: "Billing", href: "#billing" },
        ],
      },
      { id: "archive", label: "Archive", href: "#archive", icon: archive, disabled: true },
    ],
  },
  { label: "Account", items: [{ id: "settings", label: "Settings", icon: settings }] },
];

const meta = preview.meta({
  tags: ["serial"],
  title: "Components/Structure/SideNav",
  component: SideNav,
  args: { label: "Main", items: ITEMS, current: "inbox", collapsed: false, size: "md", onNavigate: fn() },
  argTypes: {
    current: { control: "select", options: ["home", "inbox", "starred", "members", "billing", "settings"] },
    collapsed: { control: "boolean" },
    placement: { control: "inline-radio", options: ["start", "end"] },
    footer: { control: false },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
  },
});

export const MarksTheCurrentPage = meta.story({
  tags: ["visual"],
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Main" });
    await expect(nav).toBeVisible();
    const inboxLink = canvas.getByRole("link", { name: "Inbox 3" });
    await expect(inboxLink).toHaveAttribute("aria-current", "page");
    await expect(inboxLink).toHaveAttribute("href", "#inbox");
    await expect(nav.querySelectorAll("[aria-current]")).toHaveLength(1);
    // Sections are named lists.
    await expect(canvas.getByRole("list", { name: "Workspace" })).toBeVisible();
    await expect(canvas.getByRole("list", { name: "Account" })).toBeVisible();
  },
});

export const GroupsExpandAndCollapse = meta.story({
  play: async ({ canvas, userEvent }) => {
    const team = canvas.getByRole("button", { name: "Team" });
    await expect(team).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByRole("link", { name: "Members" })).toBeNull();
    await userEvent.click(team);
    await expect(team).toHaveAttribute("aria-expanded", "true");
    const members = canvas.getByRole("link", { name: "Members" });
    await expect(members).toBeVisible();
    await expect(document.getElementById(team.getAttribute("aria-controls") as string)).toContainElement(
      members,
    );
    // Keyboard: Enter and Space toggle like any button.
    team.focus();
    await userEvent.keyboard("{Enter}");
    await expect(team).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard(" ");
    await expect(team).toHaveAttribute("aria-expanded", "true");
    // Children are indented under their group.
    await expect(members.getBoundingClientRect().left).toBeGreaterThan(team.getBoundingClientRect().left);
  },
});

export const GroupsOpenOnTheWayToTheCurrentPage = meta.story({
  render: (args) => {
    function Shell() {
      const [current, setCurrent] = useState("home");
      return (
        <Stack gap="4">
          <SideNav {...args} current={current} />
          <Button onClick={() => setCurrent("billing")}>Go to billing</Button>
        </Stack>
      );
    }
    return <Shell />;
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("button", { name: "Team" })).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(canvas.getByRole("button", { name: "Go to billing" }));
    await expect(canvas.getByRole("button", { name: "Team" })).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("link", { name: "Billing" })).toHaveAttribute("aria-current", "page");
  },
});

export const ChoosingAnItem = meta.story({
  args: {
    onNavigate: fn((_id: string, event: { preventDefault: () => void }) => event.preventDefault()),
  },
  play: async ({ args, canvas, userEvent }) => {
    const before = location.hash;
    await userEvent.click(canvas.getByRole("link", { name: "Home" }));
    await expect(args.onNavigate).toHaveBeenLastCalledWith("home", expect.anything());
    // The app routed on the client: the browser did not follow the link.
    await expect(location.hash).toBe(before);
    // Items without href are buttons that only call onNavigate.
    const settingsItem = canvas.getByRole("button", { name: "Settings" });
    settingsItem.focus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onNavigate).toHaveBeenLastCalledWith("settings", expect.anything());
    // Disabled items do nothing.
    const archive = canvas.getByRole("button", { name: "Archive" });
    await expect(archive).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(archive);
    await expect(args.onNavigate).toHaveBeenCalledTimes(2);
  },
});

export const WorksWithYourRouter = meta.story({
  args: {
    renderLink: ({ href, children, ...props }) => (
      <a {...props} href={`/app${href.slice(1)}`} data-router="yes">
        {children}
      </a>
    ),
  },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Inbox 3" });
    await expect(link).toHaveAttribute("data-router", "yes");
    await expect(link).toHaveAttribute("href", "/appinbox");
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(link).toHaveClass("cy-side-nav-link");
  },
});

export const CollapsedToARail = meta.story({
  args: { collapsed: true, defaultExpanded: ["team"], onCollapsedChange: fn() },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const nav = canvas.getByRole("navigation", { name: "Main" });
    await expect(nav.getBoundingClientRect().width).toBeLessThan(80);
    // Labels are hidden from sight but still name every item.
    const homeLink = canvas.getByRole("link", { name: "Home" });
    const label = homeLink.querySelector(".cy-side-nav-label") as HTMLElement;
    await expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    // The badge shrinks into the corner and leaves the icon visible.
    const inboxLink = canvas.getByRole("link", { name: "Inbox 3" });
    const icon = (inboxLink.querySelector(".cy-side-nav-icon") as Element).getBoundingClientRect();
    const badge = (inboxLink.querySelector(".cy-side-nav-badge") as Element).getBoundingClientRect();
    await expect(badge.bottom).toBeLessThan(icon.top + icon.height / 2);
    // Keyboard focus shows the label in a tooltip.
    await userEvent.tab();
    await expect(homeLink).toHaveFocus();
    const tip = canvasElement.ownerDocument.getElementById(
      homeLink.getAttribute("aria-describedby") as string,
    );
    await waitFor(() => expect((tip as HTMLElement).matches(":popover-open")).toBe(true));
    await shownFully(tip as HTMLElement);
    await expect(tip).toHaveTextContent("Home");
    // Groups do not open inside the rail: they ask for the full navigation.
    await expect(canvas.queryByRole("link", { name: "Members" })).toBeNull();
    const team = canvas.getByRole("button", { name: "Team" });
    await expect(team).not.toHaveAttribute("aria-expanded");
    await userEvent.click(team);
    await expect(args.onCollapsedChange).toHaveBeenCalledWith(false);
  },
});

export const RailExpandsToTheGroup = meta.story({
  args: { collapsed: true },
  render: (args) => {
    function Shell() {
      const [collapsed, setCollapsed] = useState(true);
      return <SideNav {...args} collapsed={collapsed} onCollapsedChange={setCollapsed} />;
    }
    return <Shell />;
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Team" }));
    // Widened, with the chosen group open.
    await expect(canvas.getByRole("button", { name: "Team" })).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("link", { name: "Members" })).toBeVisible();
  },
});

export const HitAreas = meta.story({
  play: async ({ canvasElement }) => {
    for (const row of canvasElement.querySelectorAll(".cy-side-nav-link:not([hidden] *)")) {
      await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    }
  },
});

export const TouchRows = meta.story({
  tags: ["touch", "!dev"],
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    for (const row of canvasElement.querySelectorAll(".cy-side-nav-link:not([hidden] *)")) {
      await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
    await userEvent.pointer({ keys: "[TouchA]", target: canvas.getByRole("button", { name: "Settings" }) });
    await expect(args.onNavigate).toHaveBeenLastCalledWith("settings", expect.anything());
  },
});

export const FollowsTheTextDirection = meta.story({
  render: (args) => (
    <div dir="rtl">
      <SideNav {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Inbox 3" });
    const box = link.getBoundingClientRect();
    const bar = getComputedStyle(link, "::before");
    // The current-page bar is on the inline start: the right in right-to-left text.
    await expect(bar.right).toBe("0px");
    const icon = link.querySelector(".cy-side-nav-icon") as Element;
    await expect(icon.getBoundingClientRect().right).toBeGreaterThan(box.right - 40);
  },
});

export const ReadableInLightAndDark = meta.story({
  render: (args) => (
    <Stack gap="4">
      {(["light", "dark"] as const).map((mode) => (
        <CynosureTheme key={mode} mode={mode}>
          <div className="surface" style={{ background: "var(--cy-color-surface)" }}>
            <SideNav {...args} label={`Main (${mode})`} defaultExpanded={["team"]} />
          </div>
        </CynosureTheme>
      ))}
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    for (const surface of canvasElement.querySelectorAll(".surface")) {
      const page = getComputedStyle(surface).backgroundColor;
      const currentRow = surface.querySelector('[aria-current="page"]') as Element;
      const s = getComputedStyle(currentRow);
      await expect(contrast(s.color, s.backgroundColor)).toBeGreaterThanOrEqual(4.5);
      for (const el of surface.querySelectorAll(
        ".cy-side-nav-heading, .cy-side-nav-link:not([aria-current])",
      )) {
        await expect(contrast(getComputedStyle(el).color, page)).toBeGreaterThanOrEqual(4.5);
      }
    }
  },
});

export const DefaultsWithoutACurrentPage = meta.story({
  args: { size: "sm", className: "host-nav", style: { marginInline: 8 } },
  render: ({ current: _current, onNavigate: _onNavigate, ...args }) => <SideNav {...args} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const nav = canvasElement.querySelector(".host-nav") as HTMLElement;
    await expect(nav).toHaveAttribute("data-size", "sm");
    // Nothing is current and every group starts closed.
    await expect(nav.querySelector("[aria-current]")).toBeNull();
    await expect(canvas.getByRole("button", { name: "Team" })).toHaveAttribute("aria-expanded", "false");
    // Without onNavigate a button item is harmless.
    await userEvent.click(canvas.getByRole("button", { name: "Settings" }));
    await expect(canvas.getByRole("button", { name: "Settings" })).toBeVisible();
  },
});

export const UnknownCurrentMarksNothing = meta.story({
  args: { current: "missing" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("[aria-current]")).toBeNull();
    await expect(canvasElement.querySelector('[aria-expanded="true"]')).toBeNull();
  },
});

const add = fn();
const clearAdd = () => {
  add.mockClear();
};
const DESTINATIONS = ["Home", "Inbox", "Starred", "Settings"];
/** A phone tab bar: two destinations, the primary action in the middle, two more destinations. */
const BAR_ITEMS: NavEntry[] = [
  { id: "home", label: "Home", icon: home },
  { id: "inbox", label: "Inbox", icon: inbox },
  { kind: "action", id: "add", label: "Add", icon: plus, onClick: add },
  { id: "starred", label: "Starred", icon: star },
  { id: "settings", label: "Settings", icon: settings },
];
const rect = (el: Element) => el.getBoundingClientRect();
const centre = (el: Element) => rect(el).left + rect(el).width / 2;
const phone = (args: Parameters<typeof SideNav>[0], dir?: "rtl") => (
  <div
    className="phone"
    dir={dir}
    style={{ inlineSize: 390, paddingBlockStart: 24, background: "var(--cy-color-surface)" }}
  >
    <SideNav {...args} />
    <span className="accent" style={{ background: "var(--cy-color-accent)" }} />
  </div>
);

export const BarWithAPrimaryAction = meta.story({
  tags: ["visual"],
  args: { label: "Sections", layout: "bar", items: BAR_ITEMS, current: "home" },
  render: (args) => phone(args),
  beforeEach: clearAdd,
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const nav = canvas.getByRole("navigation", { name: "Sections" });
    // A button named by its label: not a link, and never the current page.
    const action = canvas.getByRole("button", { name: "Add" });
    await expect(action.tagName).toBe("BUTTON");
    await expect(action).not.toHaveAttribute("aria-current");
    await expect(canvas.queryByRole("link", { name: "Add" })).toBeNull();
    // Filled with the accent colour, round, in the middle of the bar, and raised above the row of destinations.
    const accent = getComputedStyle(canvasElement.querySelector(".accent") as Element).backgroundColor;
    await expect(getComputedStyle(action).backgroundColor).toBe(accent);
    await expect(getComputedStyle(action).boxShadow).not.toBe("none");
    await expect(rect(action).width).toBeCloseTo(rect(action).height, 0);
    await expect(Number.parseFloat(getComputedStyle(action).borderTopLeftRadius)).toBeGreaterThanOrEqual(
      rect(action).width / 2,
    );
    await expect(centre(action)).toBeCloseTo(centre(nav), 0);
    const homeItem = canvas.getByRole("button", { name: "Home" });
    await expect(rect(action).top).toBeLessThan(rect(homeItem).top);
    await expect(rect(action).top).toBeLessThan(rect(nav).top);
    // It sits where it was placed: after Inbox, before Starred.
    await expect(rect(action).left).toBeGreaterThanOrEqual(
      rect(canvas.getByRole("button", { name: "Inbox" })).right,
    );
    await expect(rect(action).right).toBeLessThanOrEqual(
      rect(canvas.getByRole("button", { name: "Starred" })).left,
    );
    // The destinations are unchanged: one row of equal items, the current one marked.
    const places = DESTINATIONS.map((name) => canvas.getByRole("button", { name }));
    await expect(new Set(places.map((el) => Math.round(rect(el).top))).size).toBe(1);
    await expect(new Set(places.map((el) => Math.round(rect(el).width))).size).toBe(1);
    await expect(homeItem).toHaveAttribute("aria-current", "page");
    await expect(nav.querySelectorAll("[aria-current]")).toHaveLength(1);
    // Pressing it runs its own handler and is not a navigation.
    await userEvent.click(action);
    await expect(add).toHaveBeenCalledTimes(1);
    await expect(args.onNavigate).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Starred" }));
    await expect(args.onNavigate).toHaveBeenLastCalledWith("starred", expect.anything());
    await expect(add).toHaveBeenCalledTimes(1);
  },
});

export const BarActionWithTheKeyboard = meta.story({
  args: { label: "Sections", layout: "bar", items: BAR_ITEMS, current: "home" },
  render: (args) => phone(args),
  beforeEach: clearAdd,
  play: async ({ args, canvas, userEvent }) => {
    // Tab walks the bar in order, the action in its place between the destinations.
    for (const name of ["Home", "Inbox", "Add", "Starred", "Settings"]) {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name })).toHaveFocus();
    }
    await userEvent.tab({ shift: true });
    await userEvent.tab({ shift: true });
    const action = canvas.getByRole("button", { name: "Add" });
    await expect(action).toHaveFocus();
    // Focus is shown with the ring. The tabs above are synthetic, and a browser shows the ring only once it knows the
    // keyboard is in use (an earlier story may have left it thinking the pointer was): a real, harmless key tells it.
    await pressKey("Shift");
    await waitFor(() => expect(getComputedStyle(action).boxShadow).toContain("0px 0px 0px"));
    await userEvent.keyboard("{Enter}");
    await expect(add).toHaveBeenCalledTimes(1);
    await userEvent.keyboard(" ");
    await expect(add).toHaveBeenCalledTimes(2);
    await expect(args.onNavigate).not.toHaveBeenCalled();
  },
});

export const ActionIsNeverTheCurrentPage = meta.story({
  args: { label: "Sections", layout: "bar", items: BAR_ITEMS, current: "add" },
  render: (args) => phone(args),
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Sections" });
    await expect(canvas.getByRole("button", { name: "Add" })).not.toHaveAttribute("aria-current");
    await expect(nav.querySelector("[aria-current]")).toBeNull();
  },
});

export const BarActionFollowsItsTokens = meta.story({
  args: { label: "Sections", layout: "bar", items: BAR_ITEMS },
  render: (args) => (
    <Stack gap="8">
      {phone(args)}
      <div
        className="themed"
        style={
          {
            "--cy-side-nav-action-size": "60px",
            "--cy-side-nav-action-lift": "20px",
          } as React.CSSProperties
        }
      >
        {phone({ ...args, label: "Themed" })}
      </div>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const [plain, themed] = canvas.getAllByRole("button", { name: "Add" }) as [HTMLElement, HTMLElement];
    const [plainHome, themedHome] = canvas.getAllByRole("button", { name: "Home" }) as [
      HTMLElement,
      HTMLElement,
    ];
    // --cy-side-nav-action-size sets the diameter; --cy-side-nav-action-lift how far it rises.
    await expect(rect(themed).width).toBeCloseTo(60, 0);
    await expect(rect(themed).height).toBeCloseTo(60, 0);
    await expect(getComputedStyle(themed).translate).toBe("0px -20px");
    await expect(rect(plain).width).toBeLessThan(60);
    const rise = (action: Element, row: Element) =>
      rect(row).top + rect(row).height / 2 - (rect(action).top + rect(action).height / 2);
    await expect(rise(themed, themedHome)).toBeCloseTo(20, 0);
    await expect(rise(plain, plainHome)).toBeGreaterThan(0);
    await expect(rise(plain, plainHome)).toBeLessThan(20);
    // A larger button rises out of the bar; the bar keeps its height.
    await expect(rect(themedHome).height).toBe(rect(plainHome).height);
    const [plainNav, themedNav] = canvas.getAllByRole("navigation") as [HTMLElement, HTMLElement];
    await expect(rect(themedNav).height).toBe(rect(plainNav).height);
  },
});

export const TouchBarAction = meta.story({
  tags: ["touch", "!dev"],
  args: { label: "Sections", layout: "bar", items: BAR_ITEMS },
  render: (args) => phone(args),
  beforeEach: clearAdd,
  play: async ({ args, canvas, userEvent }) => {
    const action = canvas.getByRole("button", { name: "Add" });
    // The button and its hit area are at least 44px on touch screens.
    await expect(rect(action).width).toBeGreaterThanOrEqual(44);
    await expect(rect(action).height).toBeGreaterThanOrEqual(44);
    const hit = getComputedStyle(action, "::before");
    await expect(Number.parseFloat(hit.width)).toBeGreaterThanOrEqual(44);
    await expect(Number.parseFloat(hit.height)).toBeGreaterThanOrEqual(44);
    for (const name of DESTINATIONS)
      await expect(rect(canvas.getByRole("button", { name })).height).toBeGreaterThanOrEqual(44);
    await userEvent.pointer({ keys: "[TouchA]", target: action });
    await expect(add).toHaveBeenCalledTimes(1);
    await expect(args.onNavigate).not.toHaveBeenCalled();
  },
});

export const BarActionFollowsTheTextDirection = meta.story({
  args: { label: "Sections", layout: "bar", items: BAR_ITEMS.slice(1) },
  render: (args) => phone(args, "rtl"),
  play: async ({ canvas }) => {
    // Inbox, Add, Starred, Settings read from the right: the action is left of Inbox and right of Starred.
    const action = canvas.getByRole("button", { name: "Add" });
    await expect(rect(action).right).toBeLessThanOrEqual(
      rect(canvas.getByRole("button", { name: "Inbox" })).left,
    );
    await expect(rect(action).left).toBeGreaterThanOrEqual(
      rect(canvas.getByRole("button", { name: "Starred" })).right,
    );
    // Off-centre here, because it is the second of four entries; still raised.
    await expect(centre(action)).toBeGreaterThan(centre(canvas.getByRole("navigation")));
    await expect(rect(action).top).toBeLessThan(rect(canvas.getByRole("button", { name: "Inbox" })).top);
  },
});

export const ActionInTheColumnAndTheRail = meta.story({
  args: {
    label: "Column",
    items: [BAR_ITEMS[0], BAR_ITEMS[2], BAR_ITEMS[1]] as NavEntry[],
    current: "home",
    size: "sm",
  },
  render: (args) => (
    <Stack gap="6">
      <SideNav {...args} />
      <SideNav {...args} label="Rail" collapsed />
      <span className="accent" style={{ background: "var(--cy-color-accent)" }} />
    </Stack>
  ),
  beforeEach: clearAdd,
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const [column, rail] = canvas.getAllByRole("button", { name: "Add" }) as [HTMLElement, HTMLElement];
    const accent = getComputedStyle(canvasElement.querySelector(".accent") as Element).backgroundColor;
    // Column: a filled accent button with its label shown, as wide as the rows, between its neighbours, not lifted.
    const [homeRow] = canvas.getAllByRole("button", { name: "Home" }) as [HTMLElement];
    const [inboxRow] = canvas.getAllByRole("button", { name: "Inbox" }) as [HTMLElement];
    await expect(column).toHaveTextContent("Add");
    await expect(getComputedStyle(column).backgroundColor).toBe(accent);
    await expect(rect(column).width).toBeCloseTo(rect(homeRow).width, 0);
    await expect(rect(column).top).toBeGreaterThanOrEqual(rect(homeRow).bottom);
    await expect(rect(column).bottom).toBeLessThanOrEqual(rect(inboxRow).top);
    await expect(getComputedStyle(column).translate).toBe("none");
    await expect(column).toHaveAttribute("data-size", "sm");
    await expect(column).not.toHaveAttribute("aria-current");
    await userEvent.click(column);
    await expect(add).toHaveBeenCalledTimes(1);
    // Rail: an icon button that keeps its name and fits the rail.
    await expect(rail).toHaveAccessibleName("Add");
    await expect(rect(rail).width).toBeCloseTo(rect(rail).height, 0);
    await expect(rect(rail).width).toBeLessThanOrEqual(
      rect(canvas.getByRole("navigation", { name: "Rail" })).width,
    );
    await userEvent.click(rail);
    await expect(add).toHaveBeenCalledTimes(2);
    await expect(args.onNavigate).not.toHaveBeenCalled();
  },
});

export const DisabledActionDoesNothing = meta.story({
  args: {
    label: "Sections",
    layout: "bar",
    items: BAR_ITEMS.map((entry) => ("kind" in entry ? { ...entry, disabled: true } : entry)),
  },
  render: (args) => phone(args),
  beforeEach: clearAdd,
  play: async ({ canvas, userEvent }) => {
    const action = canvas.getByRole("button", { name: "Add" });
    await expect(action).toBeDisabled();
    await userEvent.click(action);
    await expect(add).not.toHaveBeenCalled();
  },
});

export const BarWithoutAnActionIsUnchanged = meta.story({
  args: { label: "Sections", layout: "bar", items: ITEMS, current: "inbox" },
  render: (args) => phone(args),
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const nav = canvas.getByRole("navigation", { name: "Sections" });
    // Sections are flattened and a group is one item: six equal items in one row filling the bar.
    const rows = [...nav.querySelectorAll(".cy-side-nav-link")];
    await expect(rows).toHaveLength(6);
    await expect(canvasElement.querySelector("[data-action]")).toBeNull();
    await expect(new Set(rows.map((el) => Math.round(rect(el).top))).size).toBe(1);
    await expect(
      Math.max(...rows.map((el) => rect(el).width)) - Math.min(...rows.map((el) => rect(el).width)),
    ).toBeLessThan(1);
    await expect(canvas.queryByText("Workspace")).toBeNull();
    await expect(canvas.getByRole("link", { name: "Inbox 3" })).toHaveAttribute("aria-current", "page");
    const team = canvas.getByRole("button", { name: "Team" });
    await expect(team).not.toHaveAttribute("aria-expanded");
    await userEvent.click(team);
    await expect(args.onNavigate).toHaveBeenLastCalledWith("team", expect.anything());
    // Tab moves from one item to the next (the bar has no arrow-key roving).
    (rows[0] as HTMLElement).focus();
    await userEvent.tab();
    await expect(rows[1]).toHaveFocus();
  },
});

export const BarActionStableUnderHostileHost = meta.story({
  args: { label: "Sections", layout: "bar", items: BAR_ITEMS, current: "home" },
  render: (args) => phone(args),
  play: async ({ canvasElement }) => {
    const props = [
      "display",
      "width",
      "height",
      "background-color",
      "color",
      "border-top-width",
      "border-top-left-radius",
      "padding-left",
      "translate",
      "box-sizing",
    ];
    for (const selector of [".cy-side-nav-action", "[data-action]", ".cy-side-nav-action svg"]) {
      const { clean, hostile } = computeUnderHostileHost(canvasElement, selector, props);
      await expect({ selector, ...hostile }).toEqual({ selector, ...clean });
    }
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector(".cy-side-nav-link")).not.toBeNull());
    const props = [
      "display",
      "height",
      "font-size",
      "font-weight",
      "color",
      "padding-left",
      "text-decoration-line",
      "list-style-type",
      "box-sizing",
    ];
    for (const selector of [
      ".cy-side-nav",
      ".cy-side-nav-list",
      ".cy-side-nav-link",
      "[aria-current] ",
      ".cy-side-nav-heading",
    ]) {
      const { clean, hostile } = computeUnderHostileHost(canvasElement, selector.trim(), props);
      await expect({ selector, ...hostile }).toEqual({ selector, ...clean });
    }
  },
});

/** An editor's activity bar: views at the top; settings, notifications and an action pinned to the bottom. */
const ACTIVITY: NavEntry[] = [
  { id: "explorer", label: "Explorer", icon: database },
  { id: "search", label: "Search", icon: search, badge: <Badge tone="accent">12</Badge> },
  { id: "plugins", label: "Plugins", icon: puzzle },
];
const notify = fn();
const ACTIVITY_FOOTER: NavEntry[] = [
  { kind: "action", id: "notify", label: "Notifications", icon: bell, onClick: notify },
  { id: "settings", label: "Settings", icon: settings },
];
const tall = (args: Parameters<typeof SideNav>[0], dir?: "rtl") => (
  <div
    dir={dir}
    style={{
      display: "flex",
      justifyContent: args.placement === "end" ? "flex-end" : "flex-start",
      blockSize: 420,
      border: "var(--cy-border-width) solid var(--cy-color-line)",
    }}
  >
    <SideNav {...args} />
  </div>
);
const tipOf = (el: Element) =>
  el.ownerDocument.getElementById(el.getAttribute("aria-describedby") as string) as HTMLElement;

export const AnActivityBar = meta.story({
  tags: ["visual"],
  args: {
    label: "Views",
    items: ACTIVITY,
    footer: ACTIVITY_FOOTER,
    current: "explorer",
    collapsed: true,
  },
  render: (args) => tall(args),
  beforeEach: () => {
    notify.mockClear();
  },
  play: async ({ args, canvas, userEvent }) => {
    // A navigation landmark on its own, without AppShell.
    const nav = canvas.getByRole("navigation", { name: "Views" });
    const explorer = canvas.getByRole("button", { name: "Explorer" });
    const settingsRow = canvas.getByRole("button", { name: "Settings" });
    const bellButton = canvas.getByRole("button", { name: "Notifications" });
    // The footer is pinned to the bottom of the rail, apart from the views.
    await expect(rect(nav).height).toBeCloseTo((nav.parentElement as HTMLElement).clientHeight, 0);
    await expect(rect(nav).bottom - rect(settingsRow).bottom).toBeLessThan(24);
    await expect(
      rect(bellButton).top - rect(canvas.getByRole("button", { name: "Plugins" })).bottom,
    ).toBeGreaterThan(150);
    // The current view gets the indicator on the inline start.
    await expect(explorer).toHaveAttribute("aria-current", "page");
    await expect(getComputedStyle(explorer, "::before").left).toBe("0px");
    // Tab runs through the views and then the footer, in order.
    explorer.focus();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Search 12" })).toHaveFocus();
    await userEvent.tab();
    await userEvent.tab();
    await expect(bellButton).toHaveFocus();
    await userEvent.tab();
    await expect(settingsRow).toHaveFocus();
    // Footer entries are ordinary entries: an item navigates and can be current, an action only acts.
    await userEvent.keyboard("{Enter}");
    await expect(args.onNavigate).toHaveBeenLastCalledWith("settings", expect.anything());
    await userEvent.click(bellButton);
    await expect(notify).toHaveBeenCalledTimes(1);
    await expect(args.onNavigate).toHaveBeenCalledTimes(1);
    // Tooltips sit on the inline end, away from the window edge.
    focusWithTab(settingsRow);
    await waitFor(() => expect(tipOf(settingsRow).matches(":popover-open")).toBe(true));
    await shownFully(tipOf(settingsRow));
    await expect(rect(tipOf(settingsRow)).left).toBeGreaterThanOrEqual(rect(settingsRow).right);
  },
});

export const FooterItemIsCurrent = meta.story({
  args: { label: "Views", items: ACTIVITY, footer: ACTIVITY_FOOTER, current: "settings" },
  // In a plain block of fixed height (not a flex row), the navigation still fills it.
  render: (args) => (
    <div style={{ blockSize: 420 }}>
      <SideNav {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    // Expanded too, the footer sits at the bottom and its items show labels.
    const settingsRow = canvas.getByRole("button", { name: "Settings" });
    await expect(settingsRow).toHaveAttribute("aria-current", "page");
    await expect(settingsRow).toHaveTextContent("Settings");
    await expect(canvas.getByRole("button", { name: "Notifications" })).toHaveTextContent("Notifications");
    const nav = canvas.getByRole("navigation", { name: "Views" });
    await expect(rect(nav).bottom - rect(settingsRow).bottom).toBeLessThan(24);
    await expect(canvas.getByRole("button", { name: "Explorer" })).not.toHaveAttribute("aria-current");
  },
});

export const ARailOnTheEnd = meta.story({
  args: {
    label: "Panels",
    items: ACTIVITY,
    footer: ACTIVITY_FOOTER,
    current: "search",
    collapsed: true,
    placement: "end",
  },
  render: (args) => tall(args),
  play: async ({ canvas }) => {
    const searchRow = canvas.getByRole("button", { name: "Search 12" });
    // The indicator is on the inline end, the side facing the content.
    const bar = getComputedStyle(searchRow, "::before");
    await expect(bar.right).toBe("0px");
    await expect(bar.left).not.toBe("0px");
    // Tooltips open towards the inline start.
    focusWithTab(searchRow);
    await waitFor(() => expect(tipOf(searchRow).matches(":popover-open")).toBe(true));
    await shownFully(tipOf(searchRow));
    await expect(rect(tipOf(searchRow)).right).toBeLessThanOrEqual(rect(searchRow).left);
    const bellButton = canvas.getByRole("button", { name: "Notifications" });
    focusWithTab(bellButton);
    await waitFor(() => expect(tipOf(bellButton).matches(":popover-open")).toBe(true));
    await shownFully(tipOf(bellButton));
    await expect(rect(tipOf(bellButton)).right).toBeLessThanOrEqual(rect(bellButton).left);
  },
});

export const ARailOnTheEndRightToLeft = meta.story({
  args: { label: "Panels", items: ACTIVITY, current: "search", placement: "end" },
  render: (args) => tall(args, "rtl"),
  play: async ({ canvas }) => {
    // The inline end is the left in right-to-left text, expanded or not.
    const searchRow = canvas.getByRole("button", { name: "Search 12" });
    await expect(getComputedStyle(searchRow, "::before").left).toBe("0px");
  },
});

export const BadgeOverTheIconInTheRail = meta.story({
  args: { label: "Views", items: ACTIVITY, current: "explorer", collapsed: true },
  // A wide rail (as a theme may set), so the row's corner is far from the icon.
  render: (args) => (
    <div style={{ "--cy-side-nav-rail-width": "96px" } as CSSProperties}>
      <Stack direction="row" gap="6">
        {tall(args)}
        {tall({ ...args, label: "RTL" }, "rtl")}
      </Stack>
    </div>
  ),
  play: async ({ canvas }) => {
    const [ltr, rtl] = canvas.getAllByRole("button", { name: "Search 12" }) as [HTMLElement, HTMLElement];
    await expect(rect(canvas.getAllByRole("navigation")[0] as HTMLElement).width).toBeCloseTo(96, 0);
    // The badge sits on the icon's top inline-end corner, not at the far edge of the row.
    for (const [row, dir] of [
      [ltr, "ltr"],
      [rtl, "rtl"],
    ] as const) {
      const icon = rect(row.querySelector(".cy-side-nav-icon") as Element);
      const badge = rect(row.querySelector(".cy-side-nav-badge") as Element);
      await expect({ dir, above: badge.top < icon.top + icon.height / 2 }).toEqual({ dir, above: true });
      await expect({ dir, overlaps: badge.bottom > icon.top }).toEqual({ dir, overlaps: true });
      if (dir === "ltr") {
        await expect(badge.left).toBeLessThan(icon.right);
        await expect(badge.right).toBeGreaterThan(icon.right);
      } else {
        await expect(badge.right).toBeGreaterThan(icon.left);
        await expect(badge.left).toBeLessThan(icon.left);
      }
      await expect(badge.right).toBeLessThanOrEqual(rect(row).right);
      await expect(badge.left).toBeGreaterThanOrEqual(rect(row).left);
    }
  },
});

export const FooterInTheBar = meta.story({
  args: { label: "Sections", layout: "bar", items: ACTIVITY, footer: ACTIVITY_FOOTER, current: "settings" },
  render: (args) => phone(args),
  play: async ({ canvas, canvasElement }) => {
    // A bar has no bottom: the footer's entries end the row.
    const rows = [...canvasElement.querySelectorAll(".cy-side-nav-link, .cy-side-nav-action")];
    await expect(rows).toHaveLength(5);
    await expect(new Set(rows.map((el) => Math.round(rect(el).top + rect(el).height / 2))).size).toBe(2);
    await expect(rows.at(-1)).toBe(canvas.getByRole("button", { name: "Settings" }));
    await expect(rows.at(-1)).toHaveAttribute("aria-current", "page");
  },
});

export const TouchFooter = meta.story({
  tags: ["touch", "!dev"],
  args: { label: "Views", items: ACTIVITY, footer: ACTIVITY_FOOTER, collapsed: true },
  render: (args) => tall(args),
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    for (const row of canvasElement.querySelectorAll(".cy-side-nav-footer .cy-side-nav-link")) {
      await expect(rect(row).height).toBeGreaterThanOrEqual(44);
    }
    await userEvent.pointer({ keys: "[TouchA]", target: canvas.getByRole("button", { name: "Settings" }) });
    await expect(args.onNavigate).toHaveBeenLastCalledWith("settings", expect.anything());
  },
});

export const FooterStableUnderHostileHost = meta.story({
  args: { label: "Views", items: ACTIVITY, footer: ACTIVITY_FOOTER, collapsed: true, placement: "end" },
  render: (args) => tall(args),
  play: async ({ canvasElement }) => {
    const props = ["display", "height", "margin-top", "padding-left", "box-sizing", "right", "position"];
    for (const selector of [".cy-side-nav", ".cy-side-nav-footer", ".cy-side-nav-badge"]) {
      const { clean, hostile } = computeUnderHostileHost(canvasElement, selector, props);
      await expect({ selector, ...hostile }).toEqual({ selector, ...clean });
    }
  },
});

/** A footer of the product's own controls: a Help menu and the colour mode. */
const helpPicked = fn();
const ControlsFooter = (
  <>
    <Menu
      label="Help"
      items={[
        { value: "docs", label: "Documentation" },
        { value: "keys", label: "Keyboard shortcuts" },
      ]}
      onSelect={helpPicked}
      trigger={(props) => (
        <Button {...props} variant="ghost">
          Help
        </Button>
      )}
    />
    <ThemeToggle variant="cycle" storageKey="cy-story-side-nav-footer" />
  </>
);

export const AFooterOfAnyContent = meta.story({
  args: { label: "Main", items: ITEMS, footer: ControlsFooter, current: "home" },
  render: (args) => tall(args),
  play: async ({ canvas, userEvent }) => {
    const nav = canvas.getByRole("navigation", { name: "Main" });
    const help = canvas.getByRole("button", { name: "Help" });
    const toggle = canvas.getByRole("button", { name: /Colour mode/ });
    // Inside the navigation, pinned to its bottom, under the items.
    await expect(nav).toContainElement(help);
    await expect(nav).toContainElement(toggle);
    await expect(rect(nav).bottom - rect(toggle).bottom).toBeLessThan(48);
    await expect(rect(help).top).toBeGreaterThan(
      rect(canvas.getByRole("link", { name: /Inbox/ })).bottom + 100,
    );
    // In the Tab order after the items, and working as themselves.
    canvas.getByRole("button", { name: "Settings" }).focus();
    await userEvent.tab();
    await expect(help).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(document.querySelector('[role="menu"]:popover-open')).not.toBeNull());
    await userEvent.keyboard("{Enter}");
    await expect(helpPicked).toHaveBeenLastCalledWith("docs");
  },
});

export const AFooterOfContentInTheRail = meta.story({
  args: { label: "Main", items: ITEMS, footer: ControlsFooter, current: "home", collapsed: true },
  render: (args) => tall(args),
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Main" });
    await expect(nav).toHaveAttribute("data-collapsed");
    // The rail keeps the content (the product decides how it fits), at its bottom.
    await expect(nav).toContainElement(canvas.getByRole("button", { name: "Help" }));
    await expect(rect(nav).height).toBeCloseTo((nav.parentElement as HTMLElement).clientHeight, 0);
  },
});

export const AFooterOfContentUnderHostileHost = meta.story({
  args: { label: "Main", items: ITEMS, footer: ControlsFooter },
  render: (args) => tall(args),
  play: async ({ canvasElement }) => {
    const { clean, hostile } = computeUnderHostileHost(canvasElement, ".cy-side-nav-footer", [
      "display",
      "margin-top",
      "gap",
    ]);
    await expect(hostile).toEqual(clean);
  },
});
