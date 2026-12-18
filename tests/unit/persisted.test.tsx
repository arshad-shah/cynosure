// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { type PersistStorage, usePersistedState } from "../../src/foundations/persisted";

afterEach(cleanup);

function Stored({ storage, parse }: { storage: PersistStorage; parse: (raw: string) => number | undefined }) {
  const [value] = usePersistedState<number>(undefined, 1, undefined, {
    key: "k",
    storage,
    parse,
    serialize: String,
  });
  return <output>{value}</output>;
}

const throwing = (raw: string) => {
  if (raw === "bad") throw new SyntaxError("not a number");
  return Number(raw);
};

/** Resolves after `promise` settles, collecting any rejection nobody handled meanwhile. */
async function unhandledAfter(promise: Promise<unknown>) {
  const seen: unknown[] = [];
  const onUnhandled = (reason: unknown) => seen.push(reason);
  process.on("unhandledRejection", onUnhandled);
  try {
    await act(async () => {
      await promise.catch(() => {});
      await new Promise((r) => setTimeout(r, 10));
    });
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
  return seen;
}

describe("usePersistedState", () => {
  it("ignores stored text that parse throws on, from async storage, without an unhandled rejection", async () => {
    const read = Promise.resolve("bad");
    const { getByText } = render(<Stored storage={{ get: () => read, set: () => {} }} parse={throwing} />);
    expect(await unhandledAfter(read)).toEqual([]);
    expect(getByText("1")).toBeTruthy();
  });

  it("ignores stored text that parse throws on, from sync storage", () => {
    const { getByText } = render(<Stored storage={{ get: () => "bad", set: () => {} }} parse={throwing} />);
    expect(getByText("1")).toBeTruthy();
  });

  it("reads a value from async storage", async () => {
    const read = Promise.resolve("7");
    const { getByText } = render(<Stored storage={{ get: () => read, set: () => {} }} parse={throwing} />);
    expect(await unhandledAfter(read)).toEqual([]);
    expect(getByText("7")).toBeTruthy();
  });
});
