/**
 * The path the site is served under: `/` for a site at its own address, or a sub-path such as `/cynosure/` when it
 * is one section of a bigger site. Set with `base` in `docs.config.ts` or `DOCS_BASE` at build time (see
 * `vite.config.ts`); Vite hands it to the app as `import.meta.env.BASE_URL`.
 *
 * Inside the engine every route stays root-relative (`/theming/`), so page data, navigation and search are the same
 * whatever the base. The base is added only where a link is written into the page (`withBase`) and taken off where
 * the browser's address is read (`stripBase`). With the default `/` both are the identity.
 */
export const base: string = import.meta.env.BASE_URL || "/";

/** `/theming/` → `/cynosure/theming/`. Leaves anything that is not a root-relative path (`https:`, `#`, `//`) alone. */
export function withBase(href: string): string;
export function withBase(href: string | undefined): string | undefined;
export function withBase(href: string | undefined) {
  if (base === "/" || !href || !href.startsWith("/") || href.startsWith("//")) return href;
  return base + href.slice(1);
}

/** `/cynosure/theming/` → `/theming/`: the route an address names. Paths outside the base are left alone. */
export function stripBase(pathname: string): string {
  if (base === "/") return pathname;
  if (`${pathname}/`.startsWith(base)) return `/${pathname.slice(base.length)}`;
  return pathname;
}
