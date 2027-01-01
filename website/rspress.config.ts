import { readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from '@rspress/core';

import { changelogPage } from './plugins/changelog.ts';
import { fillIn } from './plugins/fill-in.ts';

const NAME = 'react-native-shortcut-kit';
const ORIGIN = 'https://react-native-shortcut-kit.github.io';
const BASE = '/'; // also read by scripts/check-links.js
const GITHUB = 'https://github.com/unofficialmohit/react-native-shortcut-kit';

const here = import.meta.dirname;
const project = JSON.parse(readFileSync(path.join(here, '../package.json'), 'utf8'));

export default defineConfig({
  root: path.join(here, 'docs'),
  outDir: path.join(here, 'build'),
  base: BASE,
  title: NAME,
  description:
    'App icon shortcuts for React Native on Android and iOS. Icons come from a folder of PNGs, without changes to native code.',
  icon: '/favicon.svg',
  logo: '/logo.svg',
  logoText: NAME,
  siteOrigin: ORIGIN,
  lang: 'en',
  llms: true,
  sitemap: true,
  route: { cleanUrls: true },
  globalStyles: path.join(here, 'theme/styles/index.css'),
  plugins: [
    fillIn({
      VERSION: project.version,
      REACT_NATIVE: project.devDependencies['react-native'],
      REACT_NATIVE_MIN: project.peerDependencies['react-native'].replace(/[^\d.]/g, '').replace(/\.0$/, ''),
    }),
    changelogPage(path.join(here, '../CHANGELOG.md')),
  ],
  markdown: { link: { checkDeadLinks: true } },
  themeConfig: {
    enableScrollToTop: true,
    footer: {
      message:
        'MIT license. React Native is a trademark of Meta Platforms, Android of Google, and iOS and SF Symbols of Apple. This project is not part of them.',
    },
    socialLinks: [{ icon: 'github', mode: 'link', content: GITHUB }],
    editLink: { docRepoBaseUrl: `${GITHUB}/tree/main/website/docs` },
    nav: [
      { text: 'Guide', link: '/guide/introduction', activeMatch: '^/guide/' },
      { text: 'API', link: '/api/functions', activeMatch: '^/api/' },
      { text: 'Comparison', link: '/comparison', activeMatch: '^/comparison' },
      { text: 'Changelog', link: '/changelog', activeMatch: '^/changelog' },
    ],
    sidebar: {
      '/': [
        {
          text: 'Getting started',
          items: [
            { text: 'Introduction', link: '/guide/introduction' },
            { text: 'Installation', link: '/guide/installation' },
            { text: 'Your first shortcut', link: '/guide/first-shortcut' },
          ],
        },
        {
          text: 'Icons',
          items: [
            { text: 'Your own PNGs', link: '/guide/icons' },
            { text: 'System icons', link: '/guide/system-icons' },
            { text: 'Change icons at runtime', link: '/guide/runtime-icons' },
          ],
        },
        {
          text: 'Shortcuts',
          items: [
            { text: 'Handle a press', link: '/guide/presses' },
            { text: 'Pin to the home screen', link: '/guide/pinned-shortcuts' },
            { text: 'Limits', link: '/guide/limits' },
          ],
        },
        {
          text: 'API',
          items: [
            { text: 'Functions', link: '/api/functions' },
            { text: 'Shortcut', link: '/api/shortcut' },
            { text: 'Icon names', link: '/api/icon-names' },
            { text: 'Configuration', link: '/api/configuration' },
          ],
        },
        {
          text: 'Good to know',
          items: [
            { text: 'Comparison', link: '/comparison' },
            { text: 'Troubleshooting', link: '/guide/troubleshooting' },
            { text: 'Versions and updates', link: '/guide/versions' },
            { text: 'How it works', link: '/guide/how-it-works' },
          ],
        },
      ],
    },
  },
});
