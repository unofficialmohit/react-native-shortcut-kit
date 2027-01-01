'use strict';

/**
 * Creates an app from React Native's template, installs this package in it the
 * way npm would, and adds the files of `example`. Nothing else is changed, which
 * shows that apps need no native code for it.
 *
 * Usage: node tools/create-app.js <directory> [version of React Native]
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const NAME = 'ShortcutKitExample';

const { devDependencies } = require('../package.json');

function run(command, args, directory) {
  execFileSync(command, args, { cwd: directory, stdio: 'inherit' });
}

function createApp(directory, version) {
  if (fs.existsSync(directory)) {
    throw new Error(`${directory} already exists`);
  }
  run('npx', [
    ...['--yes', '@react-native-community/cli@latest', 'init', NAME],
    ...['--version', version, '--directory', directory],
    ...['--pm', 'npm', '--skip-install', '--skip-git-init'],
  ]);

  const packed = execFileSync(
    'npm',
    ['pack', '--json', '--pack-destination', directory],
    { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const [file] = packed.match(/react-native-shortcut-kit-[\w.-]+\.tgz/);
  const manifestFile = path.join(directory, 'package.json');
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  manifest.dependencies['react-native-shortcut-kit'] = `file:${file}`;
  fs.writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  run('npm', ['install', '--no-audit', '--no-fund'], directory);

  fs.cpSync(path.join(ROOT, 'example'), directory, { recursive: true });
}

const [directory, version = devDependencies['react-native']] =
  process.argv.slice(2);
if (!directory) {
  console.error('Usage: node tools/create-app.js <directory> [version]');
  process.exit(1);
}
createApp(path.resolve(directory), version);
