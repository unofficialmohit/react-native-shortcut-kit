import { readFileSync } from 'node:fs';
import type { RspressPlugin } from '@rspress/core';

/** Shows the repository's own changelog as a page. */
export function changelogPage(file: string): RspressPlugin {
  return {
    name: 'changelog-page',
    addPages() {
      const text = readFileSync(file, 'utf8')
        .replace(/^## \[(.+?)\]/gm, '## $1')
        .replace(/^(## Unreleased)\n+(?=## )/m, '');
      return [{ routePath: '/changelog', content: `---\nsidebar: false\n---\n\n${text}` }];
    },
  };
}
