import { supportsAdoptingStyleSheets } from 'lit';

const applied = new WeakMap<ShadowRoot, { css: string; set: (css: string) => void }>();

/**
 * Put user CSS (`appearance.styles`) into a shadow root, after the component's
 * own styles so equal selectors win. A `<style>` element wouldn't do that:
 * adopted stylesheets, which Lit uses, always come after it in the cascade.
 */
export function applyCustomCss(root: ShadowRoot, styles: unknown): void {
  const css = typeof styles === 'string' ? styles : '';
  let entry = applied.get(root);
  if (!entry) {
    if (!css) return;
    if (supportsAdoptingStyleSheets) {
      const sheet = new CSSStyleSheet();
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      entry = { css: '', set: (text) => sheet.replaceSync(text) };
    } else {
      const el = root.appendChild(document.createElement('style'));
      entry = { css: '', set: (text) => { el.textContent = text; } };
    }
    applied.set(root, entry);
  }
  if (entry.css === css) return;
  entry.css = css;
  entry.set(css);
}
