import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { RspressPlugin } from '@rspress/core';

type Node = { value?: string; children?: Node[] };

/** Replaces `%NAME%` in the text and the code of all pages, so that no page names a version by hand. */
export function fillIn(values: Record<string, string>): RspressPlugin {
  const names = new RegExp(`%(${Object.keys(values).join('|')})%`, 'g');
  const replace = (text: string) => text.replace(names, (_, name: string) => values[name]!);
  const visit = (node: Node): void => {
    if (node.value !== undefined) node.value = replace(node.value);
    node.children?.forEach(visit);
  };
  return {
    name: 'fill-in',
    markdown: { remarkPlugins: [() => visit] },
    // Rspress makes the search index and the Markdown versions of the pages from the original files
    afterBuild(config) {
      const folder = config.outDir!;
      for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
        if (!/\.(md|txt|json)$/.test(name)) continue;
        const file = path.join(folder, name);
        const text = readFileSync(file, 'utf8');
        const filled = replace(text);
        if (filled !== text) writeFileSync(file, filled);
      }
    },
  };
}
