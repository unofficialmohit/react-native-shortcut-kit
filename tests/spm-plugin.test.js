'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const plugin = require('../scripts/spm-plugin');

const ROOT = path.join(__dirname, '..');
let outputDir;

beforeEach(() => {
  outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shortcut-kit-'));
});

afterEach(() => {
  fs.rmSync(outputDir, { recursive: true });
});

test('links the package, because React Native leaves that to the plugin', () => {
  const result = plugin({ outputDir });
  const [{ name, path: link }] = result.packageDependencies;
  expect(result.productDependencies).toEqual([{ name, package: name }]);
  expect(fs.realpathSync(link)).toBe(fs.realpathSync(ROOT));

  const manifest = fs.readFileSync(path.join(link, 'Package.swift'), 'utf8');
  expect(manifest).toContain(`.library(name: "${name}"`);
  // `outputDir` is build/generated/autolinking of the app.
  const [, toBuild] = manifest.match(/appBuildDirectory = "(.*)"/);
  expect(path.join(link, toBuild)).toBe(path.join(outputDir, '../..'));
});

test('keeps a correct link, and replaces a wrong one', () => {
  const [{ path: link }] = plugin({ outputDir }).packageDependencies;
  const { ino } = fs.lstatSync(link);
  plugin({ outputDir });
  expect(fs.lstatSync(link).ino).toBe(ino);

  fs.rmSync(link);
  fs.symlinkSync(os.tmpdir(), link);
  plugin({ outputDir });
  expect(fs.realpathSync(link)).toBe(fs.realpathSync(ROOT));
});

test('runs the same script as CocoaPods', () => {
  const [phase] = plugin({ outputDir }).scriptPhases;
  const { dependency } = require('../react-native.config');
  const [{ name, path: file }] = dependency.platforms.ios.scriptPhases;
  expect(phase.name).toBe(name);
  expect(phase.script).toBe(fs.readFileSync(path.join(ROOT, file), 'utf8'));
});
