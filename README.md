# react-native-shortcut-kit

App shortcuts for React Native: the menu that appears when you hold an app icon, and shortcuts on the Android home
screen.

Drop your icons into a folder as PNGs and write only JavaScript. The icons become part of the app when it is built, so
you never have to open the `android` or `ios` directory.

**[Website with all docs](https://react-native-shortcut-kit.github.io/)** ·
[Comparison with other packages](https://react-native-shortcut-kit.github.io/comparison)

```tsx
import { setShortcuts, useShortcutListener } from 'react-native-shortcut-kit';

// Uses assets/shortcuts/chat.png
setShortcuts([
  { id: 'chat', title: 'New chat', icon: 'chat', data: { screen: 'Chat' } },
]);

function App() {
  useShortcutListener(({ data }) => navigate(data?.screen));
  // ...
}
```

- **No native changes.** Nothing to add to `MainActivity`, `AppDelegate`, `SceneDelegate`, the manifest, `Info.plist`,
  the Xcode project or any Gradle file
- **Icons are linked by themselves**, in all the sizes that Android and iOS use
- **SF Symbols and the icons of Android** work as well, with types for their names
- **Icons can change while the app runs**, on Android even to an image from the web
- **No press gets lost.** If a shortcut starts the app, it waits until your code is ready for it
- TurboModule for the New Architecture, with TypeScript types
- Works with CocoaPods and with Swift Package Manager
- Tested with React Native 0.89.1

## Requirements

|              |                                                                   |
| ------------ | ----------------------------------------------------------------- |
| React Native | 0.76 or newer, with the New Architecture                          |
| Android      | 7.1 (API 25) or newer. Older versions ignore shortcuts            |
| iOS          | The oldest version that your version of React Native supports     |
| Expo         | Development builds. Expo Go cannot load packages with native code |

## Installation

```sh
npm install react-native-shortcut-kit
cd ios && pod install
```

Apps that use Swift Package Manager run `npx react-native spm` in the `ios` directory instead of `pod install`. Then
rebuild the app.

## Icons

Put PNGs into `assets/shortcuts`, next to your `package.json`:

```
your-app/
├── assets/
│   └── shortcuts/
│       ├── chat.png
│       ├── cart.android.png
│       └── cart.ios.png
└── package.json
```

Use them by their name, without the extension:

```ts
await setShortcuts([
  { id: 'chat', title: 'New chat', icon: 'chat' },
  { id: 'cart', title: 'Open cart', icon: 'cart' },
]);
```

- **Rebuild the app** after you have added or changed an icon. Reloading JavaScript or an over-the-air update is not
  enough. You do not need to run `pod install` again
- **192 × 192 pixels or more** look sharp everywhere. The build creates the smaller sizes, so one file is enough
- **iOS shows only the shape.** It fills everything that is not transparent with a single color. Use a transparent
  background, or the icon becomes a solid square
- **A file for one platform** ends in `.android.png` or `.ios.png`, and is used instead of the common one
- Upper case, spaces and hyphens do not matter: `New Chat.png` can be used as `new-chat`

To use another folder, name it in the `package.json` of your app:

```json
{
  "react-native-shortcut-kit": {
    "icons": "src/images/shortcuts"
  }
}
```

### Icons without a PNG

Android and iOS have icons of their own. They need no file and no rebuild, and your editor completes their names:

```ts
await setShortcuts([
  {
    id: 'search',
    title: 'Search',
    iosSymbol: 'magnifyingglass',
    androidSystemIcon: 'ic_menu_search',
  },
]);
```

| Field               | Platform | Icons                                                                                                                                                        |
| ------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `iosSymbol`         | iOS      | [SF Symbols](https://developer.apple.com/sf-symbols/)                                                                                                        |
| `iosSystemIcon`     | iOS      | [The 29 that iOS has for shortcuts](https://developer.apple.com/documentation/uikit/uiapplicationshortcuticon/icontype), such as `compose` or `capturePhoto` |
| `androidSystemIcon` | Android  | [`android.R.drawable`](https://developer.android.com/reference/android/R.drawable), such as `ic_menu_camera`. They are drawn in dark gray on a light circle  |

Misspelled names are type errors. For an SF Symbol that is newer than the list, write `'new.symbol' as SFSymbol`. The
type is exported by this package.

### Changing an icon while the app runs

Call `setShortcuts` again. Everything that is part of the app or of the system can be used at any time, on both
platforms.

Android can also load an image that was not in `assets/shortcuts` when the app was built:

```ts
await setShortcuts([
  {
    id: 'profile',
    title: 'My profile',
    androidImage: { uri: user.photoUrl }, // or require('./profile.png')
    androidSystemIcon: 'ic_menu_myplaces',
  },
]);
```

`uri` can be a web address, a file or a `data:` address with base64. The shortcuts change when all images are loaded.
iOS has no such feature: it only accepts images that are part of the app.

### If an icon is missing

A shortcut can name several icons. The first that exists is used, in this order:

1. `androidImage`, if it can be loaded
2. `icon`, if the PNG was there when the app was built
3. `iosSymbol`, if this version of iOS has it
4. `iosSystemIcon` or `androidSystemIcon`

So add a system icon to be safe if a PNG was forgotten, or an image is offline. To use an SF Symbol on iOS and your own
PNG on Android, name the file `chat.android.png`.

## Handling a press

Use the hook in a component that stays mounted, such as the root of your app:

```tsx
import { useShortcutListener } from 'react-native-shortcut-kit';

export default function App() {
  useShortcutListener(({ id, data }) => {
    console.log('Pressed', id, data);
  });
  // ...
}
```

It receives every press, including the one that started the app. While nothing listens, the last press is kept for the
next listener. You can therefore mount the listener later, for example after the user has logged in.

### With React Navigation

Start to listen when the navigation is ready:

```tsx
import { useState } from 'react';
import {
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { useShortcutListener } from 'react-native-shortcut-kit';

// The names of your screens, and their parameters
type Screens = { Home: undefined; Chat: undefined };

export default function App() {
  const navigation = useNavigationContainerRef<Screens>();
  const [isReady, setIsReady] = useState(false);

  return (
    <NavigationContainer ref={navigation} onReady={() => setIsReady(true)}>
      {isReady && (
        <Shortcuts onPress={(screen) => navigation.navigate(screen)} />
      )}
      {/* Your navigators */}
    </NavigationContainer>
  );
}

function Shortcuts({ onPress }: { onPress: (screen: keyof Screens) => void }) {
  useShortcutListener(({ data }) => onPress(data?.screen));
  return null;
}
```

## API

### `setShortcuts(shortcuts): Promise<void>`

Replaces all shortcuts. They stay after the app is closed and after the phone restarts, so you only have to call this
when something changes. The first shortcut is the closest to the app icon.

| Field               | Type                   |                                                                      |
| ------------------- | ---------------------- | -------------------------------------------------------------------- |
| `id`                | `string`               | Required. Different for each shortcut                                |
| `title`             | `string`               | Required. Short, because launchers cut off long titles               |
| `subtitle`          | `string`               | Second line. iOS only                                                |
| `icon`              | `string`               | Name of a PNG in `assets/shortcuts`                                  |
| `androidImage`      | `require()`, `{ uri }` | Image to load now. Not returned by `getShortcuts` and listeners      |
| `iosSymbol`         | `SFSymbol`             | Name of an SF Symbol                                                 |
| `iosSystemIcon`     | `IosSystemIcon`        | Name of an icon of iOS                                               |
| `androidSystemIcon` | `AndroidSystemIcon`    | Name of an icon of Android                                           |
| `data`              | `object`               | Anything that can be written as JSON. You get it back with the press |

Most phones show up to four shortcuts. Android rejects more than it can store, which is 15 on most devices, and limits
how often an app in the background can change them.

In development, there is a warning if none of the icons of a shortcut exists.

### `getShortcuts(): Promise<Shortcut[]>`

Returns the current shortcuts.

### `clearShortcuts(): Promise<void>`

Removes all shortcuts. Those that the user has pinned to the home screen stay there.

### `useShortcutListener(listener)`

Calls `listener(shortcut)` for every press while the component is mounted.

### `addShortcutListener(listener): { remove() }`

The same outside of components. Call `remove()` to stop listening.

### `getInitialShortcut(): Shortcut | null`

Returns the shortcut that started the app, at once. Use it to choose the first screen. Listeners receive this shortcut
as well, so handle it in one of the two places.

### `canPinShortcuts(): boolean`

Whether `pinShortcut` works on this device. Always `false` on iOS, which has no such feature.

### `pinShortcut(shortcut): Promise<boolean>`

Asks the user to add a shortcut to the home screen, next to the app icons. Android 8 or newer.

```ts
if (canPinShortcuts()) {
  await pinShortcut({ id: 'chat', title: 'New chat', icon: 'chat' });
}
```

It resolves with `true` if the user was asked. Android does not tell whether they agreed.

## Troubleshooting

**The shortcut has no icon.** Rebuild the app, and look for a line with `react-native-shortcut-kit: linked` in the
output of Gradle or Xcode. It lists the icons that were found. A [system icon](#icons-without-a-png) works without a
rebuild.

**The icon is a solid square on iOS.** The PNG has a background. Make it transparent, or add a `.ios.png` without one.

**"The native code is missing".** The app was not rebuilt after the installation, or it runs in Expo Go.

**Xcode does not find Node.js.** Run this in the `ios` directory, as for React Native itself:

```sh
echo "export NODE_BINARY=$(command -v node)" > .xcode.env.local
```

## How it works

- **Android:** a Gradle task of this package turns the PNGs into resources, which are merged into your app. A shortcut
  opens a small invisible activity of this package. It remembers the press and then opens your app the way its icon does
- **iOS:** `pod install` adds a build phase to your app that copies the PNGs into it. Presses are noticed by adding to
  the delegate methods of your app while it runs. Methods that your app has itself are still called

No files are created in your `android` and `ios` directories, apart from the build phase in the Xcode project.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
