import { describe, expect, it } from "vitest";
import { staleCssBudgets } from "../../tools/size-css";

const manifest = {
  Tabs: ["base.css", "tabs.css", "menu.css"],
  TabList: ["base.css", "tabs.css", "menu.css"],
  Badge: ["base.css", "badge.css"],
};
const js = (name: string, names: string) => ({ name, import: { "dist/index.js": `{ ${names} }` } });

describe("staleCssBudgets", () => {
  it("accepts a CSS budget listing the manifest's files for every name its JS budget imports, in any order", () => {
    const checks = [
      js("Tabs", "TabList, Tabs"),
      { name: "Tabs CSS", path: ["dist/styles/menu.css", "dist/styles/base.css", "dist/styles/tabs.css"] },
    ];
    expect(staleCssBudgets(checks, manifest)).toEqual([]);
  });

  it("reports a budget missing a stylesheet the component now renders, with the list to use", () => {
    const checks = [
      js("Tabs", "Tabs"),
      { name: "Tabs CSS", path: ["dist/styles/base.css", "dist/styles/tabs.css"] },
    ];
    expect(staleCssBudgets(checks, manifest)).toEqual([
      {
        name: "Tabs CSS",
        expected: ["dist/styles/base.css", "dist/styles/tabs.css", "dist/styles/menu.css"],
      },
    ]);
  });

  it("reports a budget listing a stylesheet the component no longer uses", () => {
    const checks = [
      js("Badge", "Badge"),
      {
        name: "Badge CSS",
        path: ["dist/styles/base.css", "dist/styles/badge.css", "dist/styles/button.css"],
      },
    ];
    expect(staleCssBudgets(checks, manifest).map((s) => s.name)).toEqual(["Badge CSS"]);
  });

  it("leaves budgets that are not CSS budgets alone, and refuses a CSS budget without its JS budget", () => {
    expect(
      staleCssBudgets([{ name: "styles.css", path: "dist/styles.css" }, js("Badge", "Badge")], manifest),
    ).toEqual([]);
    expect(() => staleCssBudgets([{ name: "Badge CSS", path: [] }], manifest)).toThrow(/no JS budget/);
  });
});
