'use strict';

/**
 * Presses the shortcuts of the example app on the connected Android device, the
 * way a user would, and checks what the app receives.
 *
 * Usage: node tests/device/android.js <app-release.apk>
 *
 * Needs an app that tools/create-app.js has created. ANDROID_SERIAL chooses the
 * device if there is more than one.
 */
const { execFileSync } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const { inspect } = require('node:util');

const APP_ID = 'com.shortcutkitexample';
const APP_NAME = 'ShortcutKitExample';

const adb = (...args) =>
  execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const shell = (command) => adb('shell', command);

/** Everything on the screen that has a text, with the middle of its area. */
function readScreen() {
  let xml;
  try {
    xml = adb('exec-out', 'uiautomator dump /dev/tty');
  } catch {
    return []; // The screen is moving. Callers try again.
  }
  return [...xml.matchAll(/<node [^>]*>/g)].flatMap(([node]) => {
    const get = (name) => node.match(` ${name}=(["'])(.*?)\\1`)?.[2] ?? '';
    const text = (get('text') || get('content-desc')).replaceAll('&quot;', '"');
    const bounds = get('bounds').match(/\d+/g)?.map(Number);
    if (!text || !bounds) {
      return [];
    }
    const [left, top, right, bottom] = bounds;
    return [{ text, x: (left + right) >> 1, y: (top + bottom) >> 1 }];
  });
}

async function waitFor(what, find, seconds = 20) {
  const end = Date.now() + seconds * 1000;
  let screen;
  do {
    screen = readScreen();
    const result = find(screen);
    if (result) {
      return result;
    }
    await sleep(300);
  } while (Date.now() < end);
  const texts = screen.map(({ text }) => text).join(' | ');
  throw new Error(`Did not find ${what}. On the screen: ${texts}`);
}

const waitForText = (text, seconds) =>
  waitFor(
    `"${text}"`,
    (screen) => screen.find((item) => item.text === text),
    seconds,
  );

const tap = ({ x, y }) => shell(`input tap ${x} ${y}`);

/** Opens the list of apps and holds the icon until its menu appears. */
async function openMenu() {
  shell('input keyevent KEYCODE_HOME');
  // A swipe is ignored while the home screen still appears.
  await sleep(2000);
  const [, width, height] = shell('wm size').match(/(\d+)x(\d+)\s*$/);
  const swipe = (from, to, duration) => {
    const [start, end] = [from, to].map((part) => Math.round(height * part));
    shell(
      `input swipe ${width >> 1} ${start} ${width >> 1} ${end} ${duration}`,
    );
    return sleep(1000);
  };
  await swipe(0.8, 0.2, 200);
  // First down the list, then back up, because launchers remember the position.
  for (let page = 0; page < 24; page++) {
    const icon = readScreen().find(({ text }) => text === APP_NAME);
    if (icon) {
      shell(`input motionevent DOWN ${icon.x} ${icon.y}`);
      await sleep(1000);
      shell(`input motionevent UP ${icon.x} ${icon.y}`);
      return;
    }
    await (page < 8 ? swipe(0.75, 0.35, 500) : swipe(0.4, 0.75, 500));
  }
  throw new Error(`${APP_NAME} is not in the list of apps`);
}

/** Ends the app the way Android does it to get memory, and checks that it did. */
async function endInBackground() {
  shell('input keyevent KEYCODE_HOME');
  const end = Date.now() + 60_000;
  do {
    await sleep(1000);
    // This does nothing as long as the app still leaves the screen.
    shell(`am kill ${APP_ID}`);
    await sleep(1000);
    if (!shell(`pidof ${APP_ID} || true`).trim()) {
      return;
    }
  } while (Date.now() < end);
  throw new Error('Android did not end the app');
}

async function pressShortcut(title) {
  let shortcut;
  // Slow emulators do not always notice that the icon is held.
  for (let attempt = 1; !shortcut; attempt++) {
    await openMenu();
    shortcut = await waitForText(title, 5).catch((error) => {
      if (attempt === 4) {
        throw error;
      }
      console.log(`  The menu did not open, attempt ${attempt}`);
    });
  }
  tap(shortcut);
}

/**
 * Waits until Android has stored these icons, by the ids of the shortcuts. It does
 * that 3 seconds after they were set, and shows their data only from then on.
 */
async function waitForIcons(expected) {
  const end = Date.now() + 20_000;
  let all;
  let section;
  do {
    all = shell('dumpsys shortcut');
    // Each app has a section, which starts with its name.
    section = all
      .split(/^ +Package: /m)
      .find((text) => text.startsWith(`${APP_ID} `));
    // Newer versions hide the real ids. These are in the data of this package.
    const shortcuts = (section ?? '').matchAll(
      /^ +extras=.*?\{"id":"(\w+)".*\s+(iconRes=.*), iconUri=/gm,
    );
    const icons = new Map([...shortcuts].map(([, id, icon]) => [id, icon]));
    const isStored = ([id, icon]) => icon.test(icons.get(id) ?? '');
    if (Object.entries(expected).every(isStored)) {
      return;
    }
    await sleep(500);
  } while (Date.now() < end);
  throw new Error(
    `Android has not stored ${inspect(expected)}:\n${section ?? all}`,
  );
}

const linked = (name) => new RegExp(`drawable/shortcut_kit_${name}\\b`);
/** An icon that is not a resource of the app. */
const DRAWN = /^iconRes=0\[null\], bitmapPath=\/.*\.png$/;

const startApp = () =>
  shell(
    `am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ${APP_ID}/.MainActivity`,
  );

const CHAT = 'chat {"screen":"Chat"}';
const CART = 'cart {"screen":"Cart","items":[1,2,3]}';

const checks = {
  async 'the app sets its shortcuts'() {
    startApp();
    await waitForText('Stored: chat, cart, search, photo');
    await waitForText('Started by: app icon');
  },
  async 'every shortcut has its icon'() {
    await waitForIcons({
      chat: linked('chat'),
      cart: linked('shopping_cart'),
    });
  },
  async 'system icons are used without a PNG, and if it is missing'() {
    await waitForIcons({ search: DRAWN, photo: DRAWN });
  },
  async 'an icon can change while the app runs'() {
    tap(await waitForText('Change icon'));
    await waitForIcons({ chat: DRAWN });
    tap(await waitForText('Set shortcuts'));
    await waitForIcons({ chat: linked('chat') });
  },
  async 'a press reaches the open app once'() {
    await pressShortcut('New chat');
    await waitForText(`Pressed: ${CHAT}`);
    await waitForText('Started by: app icon');
  },
  async 'and the next one too'() {
    await pressShortcut('Open cart');
    await waitForText(`Pressed: ${CHAT}, ${CART}`);
  },
  async 'a press without a listener waits for one'() {
    tap(await waitForText('Stop listening'));
    await pressShortcut('New chat');
    tap(await waitForText('Start listening'));
    await waitForText(`Pressed: ${CHAT}, ${CART}, ${CHAT}`);
  },
  async 'a press starts the closed app'() {
    shell(`am force-stop ${APP_ID}`);
    await pressShortcut('Open cart');
    await waitForText('Started by: cart');
    await waitForText(`Pressed: ${CART}`);
  },
  async 'the icon does not repeat an old press'() {
    await endInBackground();
    startApp();
    await waitForText('Started by: app icon');
    await waitForText('Pressed: none');
  },
  async 'shortcuts can be removed'() {
    tap(await waitForText('Clear shortcuts'));
    await waitForText('Stored: none');
  },
};

async function main([apk]) {
  if (!apk) {
    throw new Error('Usage: node tests/device/android.js <app-release.apk>');
  }
  // Phones can have more users, such as a work profile.
  const installed = shell(`pm list packages --user current ${APP_ID}`);
  // Not `pm clear`: Android also removes the shortcuts then, but so late that it can
  // hit the ones that the app has set in the meantime.
  if (installed.includes(`package:${APP_ID}`)) {
    adb('uninstall', APP_ID);
  }
  adb('install', '--user', 'current', apk);
  try {
    for (const [name, check] of Object.entries(checks)) {
      await check();
      console.log(`✓ ${name}`);
    }
  } finally {
    shell('input keyevent KEYCODE_HOME');
    adb('uninstall', APP_ID);
  }
}

main(process.argv.slice(2)).catch((error) => {
  console.error(`error: ${error.message}`);
  process.exit(1);
});
