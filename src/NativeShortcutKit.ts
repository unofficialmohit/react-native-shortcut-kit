import { TurboModuleRegistry, type TurboModule } from 'react-native';

export type NativeShortcut = {
  id: string;
  title: string;
  subtitle?: string;
  /** Address of an image, or the name of a resource. Android only. */
  image?: string;
  /** Name of the linked icon, without prefix and extension. */
  icon?: string;
  iosSymbol?: string;
  /** A `UIApplicationShortcutIconType`. */
  iosSystemIcon?: number;
  /** Name of an `android.R.drawable`. */
  androidSystemIcon?: string;
  /** The shortcut as the app described it. Comes back when it is pressed. */
  json: string;
};

export interface Spec extends TurboModule {
  /** Resolves with the ids of shortcuts for which no icon was found. */
  setShortcuts(shortcuts: Array<NativeShortcut>): Promise<Array<string>>;
  /** Resolves with the `json` of each shortcut. */
  getShortcuts(): Promise<Array<string>>;
  canPinShortcuts(): boolean;
  pinShortcut(shortcut: NativeShortcut): Promise<boolean>;
  /** Returns the `json` of a press that has not been reported yet. */
  takePress(): string | null;
  /**
   * Resolves with the `json` of the next press, however long that takes. Unlike
   * the type of an event, promises are the same in all versions of React Native.
   */
  waitForPress(): Promise<string>;
}

export default TurboModuleRegistry.get<Spec>('ShortcutKit');
