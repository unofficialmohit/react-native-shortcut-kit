const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PNG } = require('pngjs');

const { linkIcons } = require('../scripts/link-icons');

let app;
let output;

beforeEach(() => {
  app = fs.mkdtempSync(path.join(os.tmpdir(), 'shortcut-kit-'));
  output = path.join(app, 'output');
  fs.mkdirSync(path.join(app, 'android'));
  fs.mkdirSync(path.join(app, 'assets/shortcuts'), { recursive: true });
  fs.writeFileSync(path.join(app, 'package.json'), '{}');
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(app, { recursive: true });
});

const RED = [255, 0, 0, 255];
const BLUE = [0, 0, 255, 255];
const CLEAR = [0, 255, 0, 0];

/** `paint` returns the color of a pixel. */
function addIcon(file, width, height, paint) {
  const image = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      image.data.set(paint(x, y), (y * width + x) * 4);
    }
  }
  const target = path.join(app, 'assets/shortcuts', file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, PNG.sync.write(image));
}

const link = (platform) =>
  linkIcons(platform, path.join(app, 'android'), output);

const list = () =>
  fs
    .readdirSync(output, { recursive: true })
    .filter((file) => file.endsWith('.png'))
    .sort();

const read = (file) => PNG.sync.read(fs.readFileSync(path.join(output, file)));

const getPixel = ({ width, data }, x, y) => [
  ...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4),
];

test('creates every size for Android', () => {
  addIcon('chat.png', 512, 512, () => RED);
  expect(link('android')).toEqual(['chat']);
  expect(list().map((file) => [file, read(file).width])).toEqual([
    ['drawable-hdpi/shortcut_kit_chat.png', 72],
    ['drawable-mdpi/shortcut_kit_chat.png', 48],
    ['drawable-xhdpi/shortcut_kit_chat.png', 96],
    ['drawable-xxhdpi/shortcut_kit_chat.png', 144],
    ['drawable-xxxhdpi/shortcut_kit_chat.png', 192],
  ]);
  expect(console.warn).not.toHaveBeenCalled();
});

test('creates both sizes for iOS', () => {
  addIcon('chat.png', 512, 512, () => RED);
  link('ios');
  expect(list().map((file) => [file, read(file).width])).toEqual([
    ['shortcut_kit_chat@2x.png', 70],
    ['shortcut_kit_chat@3x.png', 105],
  ]);
});

test('does not enlarge small images, and warns about them', () => {
  addIcon('chat.png', 100, 100, () => RED);
  link('android');
  expect(list()).toHaveLength(3);
  expect(console.warn).toHaveBeenCalledWith(
    expect.stringContaining('chat.png will look blurry'),
  );
});

test('centers images that are not square', () => {
  addIcon('wide.png', 400, 200, () => RED);
  link('android');
  const image = read('drawable-mdpi/shortcut_kit_wide.png');
  expect([image.width, image.height]).toEqual([48, 48]);
  expect(getPixel(image, 24, 11)).toEqual([0, 0, 0, 0]);
  expect(getPixel(image, 24, 12)).toEqual(RED);
  expect(getPixel(image, 24, 35)).toEqual(RED);
  expect(getPixel(image, 24, 36)).toEqual([0, 0, 0, 0]);
});

test('averages colors without those of transparent pixels', () => {
  addIcon('mixed.png', 192, 192, (x) =>
    x < 96 ? (x % 2 ? RED : CLEAR) : x % 2 ? RED : BLUE,
  );
  link('android');
  const image = read('drawable-xhdpi/shortcut_kit_mixed.png');
  expect(getPixel(image, 10, 10)).toEqual([255, 0, 0, 128]);
  expect(getPixel(image, 80, 10)).toEqual([128, 0, 128, 255]);
});

test('prefers the image for the platform', () => {
  addIcon('chat.png', 192, 192, () => RED);
  addIcon('chat.ios.png', 192, 192, () => BLUE);
  addIcon('scan.android.png', 192, 192, () => BLUE);
  expect(link('ios')).toEqual(['chat']);
  expect(getPixel(read('shortcut_kit_chat@2x.png'), 9, 9)).toEqual(BLUE);
  fs.rmSync(output, { recursive: true });
  expect(link('android')).toEqual(['chat', 'scan']);
  expect(getPixel(read('drawable-mdpi/shortcut_kit_chat.png'), 9, 9)).toEqual(
    RED,
  );
});

test('removes icons that are gone, and nothing else', () => {
  addIcon('chat.png', 192, 192, () => RED);
  link('ios');
  fs.writeFileSync(path.join(output, 'AppIcon.png'), '');
  fs.rmSync(path.join(app, 'assets/shortcuts/chat.png'));
  expect(link('ios')).toEqual([]);
  expect(list()).toEqual(['AppIcon.png']);
});

test('does not touch files that are up to date', () => {
  addIcon('chat.png', 192, 192, () => RED);
  link('ios');
  const file = path.join(output, 'shortcut_kit_chat@2x.png');
  fs.utimesSync(file, 1, 1);
  link('ios');
  expect(fs.statSync(file).mtimeMs).toBe(1000);
});

test('works without a directory of icons', () => {
  fs.rmSync(path.join(app, 'assets'), { recursive: true });
  expect(link('android')).toEqual([]);
  expect(list()).toEqual([]);
});

test('reads the directory from package.json', () => {
  addIcon('../../src/icons/chat.png', 192, 192, () => RED);
  fs.writeFileSync(
    path.join(app, 'package.json'),
    JSON.stringify({ 'react-native-shortcut-kit': { icons: 'src/icons' } }),
  );
  expect(link('android')).toEqual(['chat']);
});

test('explains what is wrong', () => {
  addIcon('New Chat.png', 192, 192, () => RED);
  addIcon('new-chat.png', 192, 192, () => RED);
  expect(() => link('android')).toThrow(
    'New Chat.png and new-chat.png would both be the icon "new_chat"',
  );

  fs.rmSync(path.join(app, 'assets/shortcuts/New Chat.png'));
  fs.writeFileSync(path.join(app, 'assets/shortcuts/broken.png'), 'text');
  expect(() => link('android')).toThrow(/broken\.png cannot be read as a PNG/);

  fs.writeFileSync(
    path.join(app, 'package.json'),
    JSON.stringify({ 'react-native-shortcut-kit': { icons: 'icnos' } }),
  );
  expect(() => link('android')).toThrow('"icons": "icnos"');
});

test('ignores other files, and says so', () => {
  fs.writeFileSync(path.join(app, 'assets/shortcuts/chat.svg'), '');
  fs.writeFileSync(path.join(app, 'assets/shortcuts/.DS_Store'), '');
  expect(link('android')).toEqual([]);
  expect(console.warn).toHaveBeenCalledTimes(1);
});
