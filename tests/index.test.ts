import type * as ShortcutKit from '../src/index';
import type { NativeShortcut } from '../src/NativeShortcutKit';

/** Resolves `waitForPress`, as the native side does. */
let mockPress: ((json: string) => void) | null = null;

const mockNative = {
  takePress: jest.fn((): string | null => null),
  waitForPress: jest.fn(
    () =>
      new Promise<string>((resolve) => {
        mockPress = resolve;
      }),
  ),
  setShortcuts: jest.fn(async (_: NativeShortcut[]): Promise<string[]> => []),
  getShortcuts: jest.fn(async () => ['{"id":"chat","title":"Chat"}']),
  canPinShortcuts: jest.fn(() => true),
  pinShortcut: jest.fn(async (_: NativeShortcut) => true),
};
let mockHasNative = true;

jest.mock('react-native', () => ({
  TurboModuleRegistry: { get: () => (mockHasNative ? mockNative : null) },
  // Images of the app have a number, as `require` returns it.
  Image: {
    resolveAssetSource: (source: number | { uri: string }) =>
      typeof source === 'number' ? { uri: `assets_image${source}` } : source,
  },
}));

const chat = { id: 'chat', title: 'Chat', data: { screen: 'Chat' } };
const cart = { id: 'cart', title: 'Cart' };
const settle = () => new Promise((resolve) => setImmediate(resolve));

async function press(shortcut: object) {
  mockPress!(JSON.stringify(shortcut));
  await settle();
}

/** A new copy, as after the start of an app. */
let kit: typeof ShortcutKit;

beforeEach(() => {
  jest.clearAllMocks();
  jest.resetModules();
  mockHasNative = true;
  mockPress = null;
  kit = require('../src/index');
});

test('passes shortcuts to the native side', async () => {
  await kit.setShortcuts([
    { ...chat, icon: 'New Chat.png', subtitle: 'Hello', iosSymbol: 'message' },
    cart,
  ]);
  const [[items]] = mockNative.setShortcuts.mock.calls as [[NativeShortcut[]]];
  expect(items[0]).toMatchObject({
    id: 'chat',
    title: 'Chat',
    subtitle: 'Hello',
    icon: 'new_chat',
    iosSymbol: 'message',
  });
  expect(JSON.parse(items[0]!.json).data).toEqual(chat.data);
  expect(items[1]).toEqual({ ...cart, json: JSON.stringify(cart) });
});

test('names icons like the build does', async () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const { PNG } = require('pngjs');
  const { linkIcons } = require('../scripts/link-icons');
  const app = fs.mkdtempSync(path.join(os.tmpdir(), 'shortcut-kit-'));
  const names = ['chat', 'New Chat', 'open-cart (2)', 'Übersicht', '1st'];
  fs.mkdirSync(path.join(app, 'assets/shortcuts'), { recursive: true });
  fs.writeFileSync(path.join(app, 'package.json'), '{}');
  for (const name of names) {
    fs.writeFileSync(
      path.join(app, `assets/shortcuts/${name}.png`),
      PNG.sync.write(new PNG({ width: 192, height: 192 })),
    );
  }
  const linked = linkIcons('ios', app, path.join(app, 'output'));
  fs.rmSync(app, { recursive: true });

  await kit.setShortcuts(
    names.map((icon, index) => ({ id: `${index}`, title: icon, icon })),
  );
  const [[items]] = mockNative.setShortcuts.mock.calls as [[NativeShortcut[]]];
  expect(items.map(({ icon }) => icon).sort()).toEqual(linked.sort());
});

test('passes icons that are not in the build', async () => {
  const systemIcons = {
    iosSystemIcon: 'search',
    androidSystemIcon: 'ic_menu_search',
  } as const;
  await kit.setShortcuts([
    { ...cart, ...systemIcons },
    { ...chat, androidImage: 7 },
    { id: 'web', title: 'Web', androidImage: { uri: 'https://a.b/c.png' } },
  ]);
  const [[items]] = mockNative.setShortcuts.mock.calls as [[NativeShortcut[]]];
  expect(items[0]).toMatchObject({
    iosSystemIcon: 5, // UIApplicationShortcutIconTypeSearch
    androidSystemIcon: 'ic_menu_search',
  });
  expect(JSON.parse(items[0]!.json)).toEqual({ ...cart, ...systemIcons });
  expect(items[1]!.image).toBe('assets_image7');
  expect(JSON.parse(items[1]!.json)).toEqual(chat);
  expect(items[2]!.image).toBe('https://a.b/c.png');
});

test('warns about shortcuts that lack their icon', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockNative.setShortcuts.mockResolvedValueOnce(['chat', 'cart']);
  await kit.setShortcuts([{ ...chat, icon: 'chat' }, cart]);
  expect(warn.mock.calls).toEqual([
    [expect.stringContaining('the shortcut "chat" has no icon')],
  ]);
  warn.mockRestore();
});

test('has types that only allow existing icons', () => {
  const shortcut: ShortcutKit.Shortcut = { ...chat };
  shortcut.iosSymbol = 'message.fill';
  // @ts-expect-error
  shortcut.iosSymbol = 'mesage.fill';
  // @ts-expect-error
  shortcut.iosSystemIcon = 'searching';
  // @ts-expect-error
  shortcut.androidSystemIcon = 'ic_menu_serch';
  // @ts-expect-error
  shortcut.androidImage = 'https://a.b/c.png';
});

test('rejects shortcuts that cannot work', async () => {
  await expect(kit.setShortcuts([chat, chat])).rejects.toThrow('same id');
  await expect(kit.setShortcuts([{ id: '', title: 'A' }])).rejects.toThrow(
    'needs an id and a title',
  );
  await expect(kit.pinShortcut({ id: 'a', title: '' })).rejects.toThrow(
    'needs an id and a title',
  );
  expect(mockNative.setShortcuts).not.toHaveBeenCalled();
});

test('returns and clears shortcuts', async () => {
  expect(await kit.getShortcuts()).toEqual([{ id: 'chat', title: 'Chat' }]);
  await kit.clearShortcuts();
  expect(mockNative.setShortcuts).toHaveBeenCalledWith([]);
});

test('reports the shortcut that started the app', async () => {
  mockNative.takePress.mockReturnValueOnce(JSON.stringify(chat));
  const listener = jest.fn();
  expect(kit.getInitialShortcut()).toEqual(chat);
  kit.addShortcutListener(listener);
  expect(listener).not.toHaveBeenCalled();
  await settle();
  expect(listener.mock.calls).toEqual([[chat]]);
  expect(kit.getInitialShortcut()).toEqual(chat);
  expect(mockNative.takePress).toHaveBeenCalledTimes(1);
});

test('reports presses to all listeners', async () => {
  const listeners = [jest.fn(), jest.fn()];
  const [first] = listeners.map((item) => kit.addShortcutListener(item));
  await settle();
  await press(chat);
  first!.remove();
  first!.remove();
  await press(cart);
  expect(listeners[0]!.mock.calls).toEqual([[chat]]);
  expect(listeners[1]!.mock.calls).toEqual([[chat], [cart]]);
  expect(kit.getInitialShortcut()).toBeNull();
});

test('keeps the last press until there is a listener', async () => {
  kit.addShortcutListener(() => {}).remove();
  await settle();
  await press(chat);
  await press(cart);

  // React's strict mode mounts twice.
  const listener = jest.fn();
  kit.addShortcutListener(listener).remove();
  kit.addShortcutListener(listener);
  await settle();
  expect(listener.mock.calls).toEqual([[cart]]);
});

test('continues after an error in a listener', async () => {
  const logError = jest.spyOn(console, 'error').mockImplementation(() => {});
  const error = new Error('Oops');
  const listener = jest.fn();
  kit.addShortcutListener(() => {
    throw error;
  });
  kit.addShortcutListener(listener);
  await press(chat);
  await press(cart);
  expect(listener.mock.calls).toEqual([[chat], [cart]]);
  expect(logError.mock.calls).toEqual([[error], [error]]);
  logError.mockRestore();
});

test('can be imported without native code, and explains it when used', async () => {
  mockHasNative = false;
  jest.resetModules();
  kit = require('../src/index');
  expect(() => kit.canPinShortcuts()).toThrow('Rebuild the app');
  await expect(kit.setShortcuts([chat])).rejects.toThrow('Rebuild the app');
});
