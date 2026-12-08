/**
 * Any text as a part of an element id, one to one: letters, digits and "-" stay; every other character (including
 * "_") becomes "_<code>_", so "a b" and "a_b" never share an id, and the id is safe in a `[id="…"]` selector.
 */
export const idPart = (value: string): string =>
  value.replace(/[^A-Za-z0-9-]/gu, (c) => `_${(c.codePointAt(0) as number).toString(36)}_`);
