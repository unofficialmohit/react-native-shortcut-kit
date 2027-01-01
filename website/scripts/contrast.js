// Checks that all text in theme/styles/tokens.css is readable on its background (WCAG AA: 4.5).
import { readFileSync } from 'node:fs';
import path from 'node:path';

const css = readFileSync(path.join(import.meta.dirname, '../theme/styles/tokens.css'), 'utf8');
const block = (start) => {
  const text = css.slice(css.indexOf(start));
  return Object.fromEntries([...text.slice(0, text.indexOf('}')).matchAll(/--dw-([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
};
const light = block('html:root {');
const modes = { light, dark: { ...light, ...block('html:root.dark {') } };
const light1 = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [high, low] = [light1(a), light1(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};
const pairs = [['text', 'bg'], ['text-soft', 'bg'], ['text-faint', 'bg'], ['text-faint', 'surface'], ['text-soft', 'surface-strong'], ['accent-text', 'bg'], ['second-text', 'second'], ['banner-text', 'banner-from']];
let failed = false;
for (const [mode, colors] of Object.entries(modes)) {
  for (const [text, back] of pairs) {
    const value = contrast(colors[text], colors[back]);
    failed ||= value < 4.5;
    console.log(`${value < 4.5 ? 'FAIL' : 'ok  '} ${mode}: ${text} on ${back} ${value.toFixed(1)}`);
  }
}
const white = contrast('#ffffff', light.accent);
failed ||= white < 4.5;
console.log(`${white < 4.5 ? 'FAIL' : 'ok  '} white on accent ${white.toFixed(1)}`);
process.exitCode = failed ? 1 : 0;
