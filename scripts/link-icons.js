'use strict';

/**
 * Makes the PNGs in the `assets/shortcuts` directory of an app part of its
 * native build. Gradle and Xcode run this, so apps never have to.
 *
 * Usage: node link-icons.js android <android directory> <resource directory>
 *        node link-icons.js ios <ios directory> <directory of the built app>
 *
 * package.json of the app can choose another directory:
 *   "react-native-shortcut-kit": { "icons": "src/icons" }
 */
const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');

const PREFIX = 'shortcut_kit_';

/** Width and height in pixels: 48 dp on Android and 35 pt on iOS. */
const SIZES = {
  android: [
    { size: 48, file: (name) => `drawable-mdpi/${name}.png` },
    { size: 72, file: (name) => `drawable-hdpi/${name}.png` },
    { size: 96, file: (name) => `drawable-xhdpi/${name}.png` },
    { size: 144, file: (name) => `drawable-xxhdpi/${name}.png` },
    { size: 192, file: (name) => `drawable-xxxhdpi/${name}.png` },
  ],
  ios: [
    { size: 70, file: (name) => `${name}@2x.png` },
    { size: 105, file: (name) => `${name}@3x.png` },
  ],
};

/** The app is the closest parent directory with a package.json. */
function findAppDirectory(nativeDirectory) {
  let directory = path.resolve(nativeDirectory);
  while (!fs.existsSync(path.join(directory, 'package.json'))) {
    const parent = path.dirname(directory);
    if (parent === directory) {
      throw new Error(`There is no package.json above ${nativeDirectory}`);
    }
    directory = parent;
  }
  return directory;
}

function getIconDirectory(appDirectory) {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(appDirectory, 'package.json'), 'utf8'),
  );
  const { icons } = manifest['react-native-shortcut-kit'] ?? {};
  const directory = path.resolve(appDirectory, icons ?? 'assets/shortcuts');
  if (icons && !fs.existsSync(directory)) {
    throw new Error(
      `package.json has "icons": "${icons}", which does not exist`,
    );
  }
  return directory;
}

/** The name that `src/index.ts` uses for the same icon. */
function toIconName(file) {
  // File systems can store letters with accents in two parts.
  return file
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');
}

/**
 * Returns the file of each icon. `chat.android.png` and `chat.ios.png` are used
 * instead of `chat.png` on their platform.
 */
function findIcons(directory, platform) {
  const icons = new Map();
  const files = fs.existsSync(directory) ? fs.readdirSync(directory) : [];
  for (const file of files.sort()) {
    const match = file.match(/^(.+?)(?:\.(android|ios))?\.png$/i);
    if (!match) {
      if (!file.startsWith('.')) {
        console.warn(`warning: ${file} is not a PNG, so it is not used`);
      }
      continue;
    }
    const [, baseName, only] = match;
    if (only && only.toLowerCase() !== platform) {
      continue;
    }
    const name = toIconName(baseName);
    const other = icons.get(name);
    if (other && Boolean(other.only) === Boolean(only)) {
      throw new Error(
        `${other.file} and ${file} would both be the icon "${name}"`,
      );
    }
    if (!other || only) {
      icons.set(name, { file, only });
    }
  }
  return new Map(
    [...icons].map(([name, { file }]) => [name, path.join(directory, file)]),
  );
}

/**
 * How much each pixel of a side contributes to the resized one: for every target
 * pixel, a list of [source pixel, share].
 */
function getShares(length, targetLength) {
  const step = length / targetLength;
  return Array.from({ length: targetLength }, (_, index) => {
    const start = index * step;
    const end = Math.min(start + step, length);
    const shares = [];
    for (let pixel = Math.floor(start); pixel < end; pixel++) {
      const covered = Math.min(pixel + 1, end) - Math.max(pixel, start);
      if (covered > 1e-9) {
        shares.push([pixel, covered / (end - start)]);
      }
    }
    return shares;
  });
}

/**
 * Fits an image into a transparent square. Every pixel is the average of the area
 * it covers, so that small icons stay smooth.
 */
function resize(image, size) {
  const scale = size / Math.max(image.width, image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const left = (size - width) >> 1;
  const top = (size - height) >> 1;
  const columns = getShares(image.width, width);
  const rows = getShares(image.height, height);

  const result = new PNG({ width: size, height: size });
  result.data.fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let [red, green, blue, alpha] = [0, 0, 0, 0];
      for (const [sourceY, shareY] of rows[y]) {
        for (const [sourceX, shareX] of columns[x]) {
          const source = (sourceY * image.width + sourceX) * 4;
          // Transparent pixels have a color too, which must not show.
          const weight = shareX * shareY * image.data[source + 3];
          red += image.data[source] * weight;
          green += image.data[source + 1] * weight;
          blue += image.data[source + 2] * weight;
          alpha += weight;
        }
      }
      if (alpha > 0) {
        const target = ((y + top) * size + x + left) * 4;
        result.data[target] = Math.round(red / alpha);
        result.data[target + 1] = Math.round(green / alpha);
        result.data[target + 2] = Math.round(blue / alpha);
        result.data[target + 3] = Math.round(alpha);
      }
    }
  }
  return result;
}

function readImage(file) {
  try {
    return PNG.sync.read(fs.readFileSync(file));
  } catch (error) {
    throw new Error(`${file} cannot be read as a PNG: ${error.message}`);
  }
}

/** Returns the content of each file to create, by its relative path. */
function createFiles(icons, platform) {
  const files = new Map();
  for (const [name, source] of icons) {
    const image = readImage(source);
    const length = Math.max(image.width, image.height);
    const [smallest, ...larger] = SIZES[platform];
    const largest = larger.at(-1).size;
    if (length < largest) {
      console.warn(
        `warning: ${path.basename(source)} will look blurry, because it has less than ${largest}x${largest} pixels`,
      );
    }
    // The system enlarges icons by itself, so larger files would be of no use.
    for (const { size, file } of [
      smallest,
      ...larger.filter((item) => item.size <= length),
    ]) {
      files.set(file(PREFIX + name), PNG.sync.write(resize(image, size)));
    }
  }
  return files;
}

/** Removes icons that no longer exist. Files that did not change are kept. */
function writeFiles(files, output) {
  fs.mkdirSync(output, { recursive: true });
  for (const entry of fs.readdirSync(output, { recursive: true })) {
    const isIcon =
      path.basename(entry).startsWith(PREFIX) && entry.endsWith('.png');
    if (isIcon && !files.has(entry.split(path.sep).join('/'))) {
      fs.rmSync(path.join(output, entry));
    }
  }
  for (const [name, content] of files) {
    const file = path.join(output, name);
    if (!fs.existsSync(file) || !fs.readFileSync(file).equals(content)) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
  }
}

function linkIcons(platform, nativeDirectory, output) {
  const directory = getIconDirectory(findAppDirectory(nativeDirectory));
  const icons = findIcons(directory, platform);
  writeFiles(createFiles(icons, platform), output);
  return [...icons.keys()];
}

function main([platform, nativeDirectory, output]) {
  if (!SIZES[platform] || !nativeDirectory || !output) {
    throw new Error(
      'Usage: link-icons.js <android|ios> <native directory> <output directory>',
    );
  }
  const names = linkIcons(platform, nativeDirectory, output);
  console.log(
    `react-native-shortcut-kit: linked ${names.length} icons${names.map((name) => ` ${name}`).join()}`,
  );
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    // Xcode and Android Studio show lines that start with "error:".
    console.error(`error: react-native-shortcut-kit: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { linkIcons, main };
