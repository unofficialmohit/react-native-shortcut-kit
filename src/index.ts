import { useEffect, useRef } from 'react';
import { Image, type ImageRequireSource } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import NativeShortcutKit, {
  type NativeShortcut,
  type Spec,
} from './NativeShortcutKit';
import {
  IOS_SYSTEM_ICONS,
  type AndroidSystemIcon,
  type IosSystemIcon,
} from './systemIcons';

export type { AndroidSystemIcon, IosSystemIcon, SFSymbol };

/**
 * A shortcut can have several icons. The first of these that exists is used:
 * `androidImage`, `icon`, `iosSymbol`, and then the system icon of the platform.
 */
export type Shortcut = {
  /** Identifies the shortcut. Has to be unique within the app. */
  id: string;
  /** Text of the shortcut. Launchers cut off long ones, so keep it short. */
  title: string;
  /** Second line below the title. iOS only. */
  subtitle?: string;
  /**
   * Name of a PNG in `assets/shortcuts`, such as `chat` for `chat.png`. The
   * image becomes part of the app when it is built.
   */
  icon?: string;
  /**
   * An image to load when the shortcut is set, so that it can change without a
   * new build: `require('./chat.png')`, or `{ uri }` with a web address, a file or
   * base64 data. Android only. `getShortcuts` and listeners do not return it.
   */
  androidImage?: ImageRequireSource | { uri: string };
  /** Name of an SF Symbol, such as `message.fill`. */
  iosSymbol?: SFSymbol;
  /** An icon that iOS has for shortcuts. */
  iosSystemIcon?: IosSystemIcon;
  /** An icon that is part of Android: the name of an `android.R.drawable`. */
  androidSystemIcon?: AndroidSystemIcon;
  /** Anything that can be written as JSON. Listeners get it back. */
  data?: Record<string, any>;
};

export type ShortcutListener = (shortcut: Shortcut) => void;

export type ShortcutSubscription = {
  /** Removes the listener. Safe to call more than once. */
  remove(): void;
};

const listeners = new Set<ShortcutListener>();
let isAttached = false;
let initial: Shortcut | null = null;
/** A press that no listener has received yet. */
let waiting: Shortcut | null = null;

function getNative(): Spec {
  if (!NativeShortcutKit) {
    throw new Error(
      'react-native-shortcut-kit: the native code is missing. Rebuild the app after installing the package. Expo Go cannot load it.',
    );
  }
  return NativeShortcutKit;
}

function deliver(shortcut: Shortcut): void {
  waiting = null;
  if (listeners.size === 0) {
    waiting = shortcut;
    return;
  }
  for (const listener of [...listeners]) {
    try {
      listener(shortcut);
    } catch (error) {
      // The other listeners still have to be called.
      console.error(error);
    }
  }
}

async function waitForPresses(native: Spec): Promise<void> {
  while (true) {
    deliver(JSON.parse(await native.waitForPress()));
  }
}

function attach(): void {
  const native = getNative();
  if (isAttached) {
    return;
  }
  isAttached = true;
  const press = native.takePress();
  if (press !== null) {
    initial = JSON.parse(press);
    waiting = initial;
  }
  waitForPresses(native);
}

/** The name that `scripts/link-icons.js` gives to the same icon. */
function toIconName(icon: string): string {
  return icon
    .replace(/\.png$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');
}

function toNative(shortcut: Shortcut): NativeShortcut {
  // The image is not stored: it can be large, and the number that `require`
  // returns can be another image after an update of the app.
  const { androidImage, ...stored } = shortcut;
  const { id, title, subtitle, icon, iosSymbol, androidSystemIcon } = stored;
  if (!id || !title) {
    throw new Error(
      `react-native-shortcut-kit: a shortcut needs an id and a title, got ${JSON.stringify(stored)}`,
    );
  }
  const native: NativeShortcut = { id, title, json: JSON.stringify(stored) };
  const image = androidImage && Image.resolveAssetSource(androidImage)?.uri;
  const iosSystemIcon = IOS_SYSTEM_ICONS.indexOf(stored.iosSystemIcon!);
  // Optional values are left out, because the native side would get them as null.
  if (subtitle) native.subtitle = subtitle;
  if (image) native.image = image;
  if (icon) native.icon = toIconName(icon);
  if (iosSymbol) native.iosSymbol = iosSymbol;
  if (iosSystemIcon >= 0) native.iosSystemIcon = iosSystemIcon;
  if (androidSystemIcon) native.androidSystemIcon = androidSystemIcon;
  return native;
}

/**
 * Replaces the shortcuts that appear when the user holds the app icon. They stay
 * until they are replaced, also after the app was closed or the phone restarted.
 */
export async function setShortcuts(
  shortcuts: readonly Shortcut[],
): Promise<void> {
  const items = shortcuts.map(toNative);
  const ids = new Set(items.map(({ id }) => id));
  if (ids.size < items.length) {
    throw new Error(
      'react-native-shortcut-kit: two shortcuts have the same id',
    );
  }
  const withoutIcon = await getNative().setShortcuts(items);
  if (__DEV__) {
    for (const { id, title, subtitle, json, ...icons } of items) {
      if (withoutIcon.includes(id) && Object.keys(icons).length > 0) {
        console.warn(
          `react-native-shortcut-kit: the shortcut "${id}" has no icon, because none of those it names exists here. Rebuild the app after adding a PNG to assets/shortcuts.`,
        );
      }
    }
  }
}

/** Returns what was last passed to `setShortcuts`. */
export async function getShortcuts(): Promise<Shortcut[]> {
  const shortcuts = await getNative().getShortcuts();
  return shortcuts.map((json) => JSON.parse(json));
}

/** Removes the shortcuts that were added with `setShortcuts`. */
export function clearShortcuts(): Promise<void> {
  return setShortcuts([]);
}

/**
 * Calls the listener whenever the user presses a shortcut. This includes the one
 * that started the app: it waits until there is a listener.
 */
export function addShortcutListener(
  listener: ShortcutListener,
): ShortcutSubscription {
  attach();
  // A function of its own, so that the same listener can be added twice.
  const registration: ShortcutListener = (shortcut) => listener(shortcut);
  listeners.add(registration);
  // Later, because the caller does not have the subscription yet.
  Promise.resolve().then(() => {
    if (waiting && listeners.size > 0) {
      deliver(waiting);
    }
  });
  return { remove: () => void listeners.delete(registration) };
}

/** `addShortcutListener` for as long as the component is mounted. */
export function useShortcutListener(listener: ShortcutListener): void {
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(() => {
    const subscription = addShortcutListener((shortcut) =>
      latest.current(shortcut),
    );
    return () => subscription.remove();
  }, []);
}

/**
 * Returns the shortcut that started the app, or null. Use it to choose the first
 * screen. Listeners get this shortcut as well.
 */
export function getInitialShortcut(): Shortcut | null {
  attach();
  return initial;
}

/**
 * Whether `pinShortcut` works here. It needs Android 8 and a launcher that
 * supports it. Always false on iOS.
 */
export function canPinShortcuts(): boolean {
  return getNative().canPinShortcuts();
}

/**
 * Asks the user to add a shortcut to the home screen, next to the app icons.
 * Android only. Resolves with false if this is not possible. True means that the
 * user was asked, not that they agreed.
 */
export async function pinShortcut(shortcut: Shortcut): Promise<boolean> {
  return getNative().pinShortcut(toNative(shortcut));
}
