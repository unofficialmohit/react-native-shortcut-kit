// Checks every link inside the built website, also the part after `#`, which Rspress doesn't check, and that no
// `%NAME%` is left.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '../build');
const config = readFileSync(path.join(import.meta.dirname, '../rspress.config.ts'), 'utf8');
const base = config.match(/const BASE = '(\/.*?)'/)[1].replace(/\/$/, '');
const pages = readdirSync(root, { recursive: true }).filter((name) => name.endsWith('.html'));
const html = new Map(pages.map((name) => [name, readFileSync(path.join(root, name), 'utf8')]));

/** Finds the file that GitHub Pages sends for an address. */
function fileOf(address) {
  if (!`${address}/`.startsWith(`${base}/`)) return undefined;
  const name = decodeURIComponent(address.slice(base.length)).replace(/^\/|\/$/g, '');
  return [name, `${name}.html`, path.join(name, 'index.html')].find(
    (file) => existsSync(path.join(root, file)) && statSync(path.join(root, file)).isFile()
  );
}

const problems = new Set();
let count = 0;
for (const [page, text] of html) {
  if (page === '404.html') continue;
  const here = `${base}/${page.replace(/(index)?\.html$/, '')}`;
  for (const [, link] of text.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
    const url = new URL(link.replaceAll('&amp;', '&'), `https://site${here}`);
    if (url.host !== 'site') continue;
    count += 1;
    const file = fileOf(url.pathname);
    if (!file) problems.add(`${here}: ${link} leads nowhere`);
    else if (url.hash && html.has(file) && !html.get(file).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`))
      problems.add(`${here}: ${link} has no such heading`);
  }
}
for (const name of readdirSync(root, { recursive: true })) {
  if (!/\.(html|md|txt|json)$/.test(name)) continue;
  for (const [value] of readFileSync(path.join(root, name), 'utf8').matchAll(/%[A-Z_]{3,}%/g))
    problems.add(`${name}: ${value} was not filled in`);
}
console.log([`${count} links on ${pages.length} pages`, ...problems].join('\n'));
process.exitCode = problems.size > 0 ? 1 : 0;
