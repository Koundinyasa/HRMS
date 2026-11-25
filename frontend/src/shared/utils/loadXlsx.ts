/**
 * Excel libraries are big (xlsx ~480 kB, xlsx-js-style ~860 kB), so pages load
 * them only when the user actually exports or imports a file.
 * The browser caches the download, so later clicks are instant.
 */
export type XlsxModule = typeof import("xlsx");
export type XlsxStyleModule = typeof import("xlsx-js-style");

/** CommonJS builds may arrive wrapped in `default`; return the real module. */
function unwrap<T extends object>(mod: T): T {
  if ("utils" in mod) return mod;
  const wrapped = (mod as { default?: T }).default;
  return wrapped ?? mod;
}

/** Plain SheetJS (no cell styles). */
export async function loadXlsx(): Promise<XlsxModule> {
  return unwrap(await import("xlsx"));
}

/** SheetJS fork with cell styles (colours, borders, bold headers). */
export async function loadXlsxStyle(): Promise<XlsxStyleModule> {
  return unwrap(await import("xlsx-js-style"));
}
