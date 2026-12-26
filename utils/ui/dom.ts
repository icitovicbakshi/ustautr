// Tiny DOM helpers shared by every view (the on-page panel and the toolbar popup). No framework: elements are built
// directly, so what ends up on the page is easy to audit. Text is always set as text, never parsed as HTML.

import brandIconSvg from '~/assets/icon.svg?raw';

type Props<K extends keyof HTMLElementTagNameMap> = Partial<Omit<HTMLElementTagNameMap[K], 'style'>>;

/** Creates an element with properties and children. Empty-string children are ignored, for optional parts. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props<K>,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  // Set ARIA props as attributes too: not every browser reflects ariaLabel and friends onto attributes.
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('aria') && typeof value === 'string') node.setAttribute(`aria-${key.slice(4).toLowerCase()}`, value);
  }
  node.append(...children.filter((child) => child !== ''));
  return node;
}

/** Text only screen readers announce, e.g. "(opens in a new tab)". */
export function srOnly(text: string): HTMLElement {
  return el('span', { className: 'sr-only' }, text);
}

/** A small spinner for "working on it" headings. */
export function spinner(): HTMLElement {
  return el('span', { className: 'spinner', ariaHidden: 'true' });
}

/** The extension's icon (assets/icon.svg, the same file the toolbar and extensions page use). */
export function brandMark(): HTMLElement {
  const mark = el('span', { className: 'brand-mark', ariaHidden: 'true' });
  mark.innerHTML = brandIconSvg; // our own static asset, bundled at build time
  return mark;
}

// ---- Icons: 16×16 stroked outlines ---------------------------------------------------------------------------------

/** Icon sizes: `ui-icon` (16px, header buttons) and `inline-icon` (14px, inside buttons and rows). */
type IconClass = 'ui-icon' | 'inline-icon';

const ICON_PATHS = {
  search: ['M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Z', 'M11 11l3.5 3.5'],
  newTab: ['M9 2h5v5', 'M14 2 7 9', 'M12 9.5V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3.5'],
  minimize: ['M3.5 8h9'],
  check: ['M3.5 8.5 6.5 11.5 12.5 5'],
  /** A clipboard with lines: "copy a report". */
  diagnostics: ['M6 2.5h4v2H6z', 'M10 3.5h1.5a1 1 0 0 1 1 1V13a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1H6', 'M6 8h4', 'M6 10.5h3'],
  arrowRight: ['M3 8h10', 'M9 4l4 4-4 4'],
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function icon(name: IconName, className: IconClass = 'inline-icon'): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);
  for (const d of ICON_PATHS[name]) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}
