'use strict';

/**
 * Moves this package to the newest React Native: changes the version it is tested
 * with, adds a line to the changelog and raises the last number of the version.
 *
 * Usage: node tools/update-react-native.js [version]      default: the newest one
 *        node tools/update-react-native.js --check        only tells what it would do
 *
 * The output has the form of GitHub's step outputs. .github/workflows/update.yml
 * runs this, tests the result and publishes it.
 */
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

const ROOT = path.join(__dirname, '..');
const REGISTRY = 'https://registry.npmjs.org';

const isStable = (version) => /^\d+\.\d+\.\d+$/.test(version);

/** Negative if the first version is the older one. */
function compareVersions(a, b) {
  const [first, second] = [a, b].map((version) =>
    version.split('.').map(Number),
  );
  const index = first.findIndex((number, i) => number !== second[i]);
  return index === -1 ? 0 : first[index] - second[index];
}

async function getManifest(name, version) {
  const url = `${REGISTRY}/${name}/${version}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url} responded with status ${response.status}`);
  }
  return response.json();
}

function raisePatch(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  return `${major}.${minor}.${patch + 1}`;
}

/** `reactNative` is the manifest of the version to move to. */
function updateManifest(manifest, reactNative) {
  const { version, peerDependencies } = reactNative;
  return {
    ...manifest,
    version: raisePatch(manifest.version),
    devDependencies: {
      ...manifest.devDependencies,
      '@react-native/babel-preset': version,
      '@types/react': peerDependencies['@types/react'],
      react: peerDependencies.react.replace(/^\D+/, ''),
      'react-native': version,
    },
  };
}

function updateChangelog(changelog, version, reactNativeVersion) {
  const start = changelog.indexOf('\n## ') + 1;
  return `${changelog.slice(0, start)}## ${version}\n\n- Tested with React Native ${reactNativeVersion}\n\n${changelog.slice(start)}`;
}

function updateReadme(readme, oldVersion, newVersion) {
  const text = `Tested with React Native ${oldVersion}`;
  if (!readme.includes(text)) {
    throw new Error(`README.md does not contain "${text}"`);
  }
  return readme.replaceAll(text, `Tested with React Native ${newVersion}`);
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { check: { type: 'boolean' } },
  });
  const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
  const write = (file, text) => fs.writeFileSync(path.join(ROOT, file), text);

  const manifest = JSON.parse(read('package.json'));
  const current = manifest.devDependencies['react-native'];
  const requested = positionals.find(Boolean);
  const reactNative = await getManifest('react-native', requested ?? 'latest');
  const { version: found } = reactNative;
  if (!isStable(found)) {
    throw new Error(`React Native ${found} is not a stable version`);
  }
  if (
    found === current ||
    (!requested && compareVersions(found, current) < 0)
  ) {
    console.error(`This package is already tested with ${current}`);
    console.log('update=false');
    return;
  }
  console.log(`update=true\nreact-native=${found}`);
  if (values.check) {
    return;
  }

  const updated = updateManifest(manifest, reactNative);
  const { version } = updated;
  // All files are prepared first, so that an error leaves nothing half done.
  const files = {
    'package.json': `${JSON.stringify(updated, null, 2)}\n`,
    'CHANGELOG.md': updateChangelog(read('CHANGELOG.md'), version, found),
    'README.md': updateReadme(read('README.md'), current, found),
  };
  for (const [file, text] of Object.entries(files)) {
    write(file, text);
  }
  console.log(`version=${version}`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`error: ${error.message}`);
    process.exit(1);
  });
}

module.exports = {
  compareVersions,
  updateChangelog,
  updateManifest,
  updateReadme,
};
