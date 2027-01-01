'use strict';

/**
 * Plugin for React Native's integration of Swift Package Manager. It adds the
 * build phase that CocoaPods apps get from react-native.config.js.
 */
const fs = require('node:fs');
const path = require('node:path');

const { dependency } = require('../react-native.config');
const { swiftpmConfig } = require('../package.json');

const ROOT = path.join(__dirname, '..');
const { name } = swiftpmConfig;
const [phase] = dependency.platforms.ios.scriptPhases;

/**
 * React Native does not link packages that have a plugin. This does it in the
 * same way: with a symbolic link, as the name of the directory has to be unique.
 * `Package.swift` depends on where this link is.
 */
function linkPackage(outputDirectory) {
  const link = path.join(outputDirectory, 'plugins', name);
  const current = fs.lstatSync(link, { throwIfNoEntry: false });
  // Xcode has the package open, so a correct link must not be replaced.
  if (!current?.isSymbolicLink() || fs.readlinkSync(link) !== ROOT) {
    fs.rmSync(link, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(ROOT, link);
  }
  return link;
}

module.exports = function plugin({ outputDir }) {
  return {
    packageDependencies: [{ name, path: linkPackage(outputDir) }],
    productDependencies: [{ name, package: name }],
    scriptPhases: [
      {
        id: 'react-native-shortcut-kit/link-icons',
        name: phase.name,
        script: fs.readFileSync(path.join(ROOT, phase.path), 'utf8'),
        position: 'end',
        alwaysOutOfDate: true,
      },
    ],
  };
};
