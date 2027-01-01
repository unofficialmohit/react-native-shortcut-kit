# Contributing

## Setup

You need Node.js (see `.nvmrc`), and Android Studio or Xcode to build for that platform.

```sh
npm install
npm run check
```

`npm run check` checks the types and the formatting, and runs the unit tests. `npm run format` formats the code.

## Trying a change

There is no app in this repository. A script creates one from React Native's template, installs the package in it the
way npm would, and adds the files of `example`. It changes no native code, which shows that apps do not have to either.

```sh
node tools/create-app.js ../shortcut-app          # newest version of React Native
node tools/create-app.js ../shortcut-app 0.76.9   # or another one
cd ../shortcut-app
npx react-native run-android
npx react-native run-ios
```

After a change, create the app again, or run `npm pack` here and install the new file there.

## Testing on a device

These press the shortcuts like a user would and check what the app receives. They need a release build of the app.

Android, on the connected device or emulator, which has to be unlocked:

```sh
(cd ../shortcut-app/android && ./gradlew :app:assembleRelease)
node tests/device/android.js ../shortcut-app/android/app/build/outputs/apk/release/app-release.apk
```

The menu of Samsung's launcher never stops moving, so Android's tools cannot read it. Use an emulator, or a device with
another launcher.

iOS, in a simulator that is created for the test and deleted afterwards:

```sh
tests/device/build-ios.sh pods ../shortcut-app   # or spm, for Swift Package Manager
tests/device/ios.sh ../shortcut-app
```

## Layout

| Path             | Content                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------- |
| `src`            | JavaScript side. `NativeShortcutKit.ts` describes the native module                     |
| `android`, `ios` | Native modules                                                                          |
| `scripts`        | Run while an app is built: `link-icons.js` creates the icons for both platforms         |
| `Package.swift`  | The iOS code for Swift Package Manager                                                  |
| `tools`          | Used in this repository only: create the test app, move to a new React Native           |
| `example`        | The files that `create-app.js` adds to the app                                          |
| `website`        | The docs at https://react-native-shortcut-kit.github.io. `npm run dev` there shows them |
| `tests`          | Unit tests, and in `tests/device` those for devices                                     |

The names of system icons are in `src/systemIcons.ts`. Those of SF Symbols come from the package
`sf-symbols-typescript`, so new ones arrive with its updates.

`src/index.ts` and `scripts/link-icons.js` derive the name of an icon in the same way. Always change both. A test
compares them.

## New versions of React Native

Updates are automatic. Every 6 hours, the workflow `Update React Native` looks for a new stable version. If there is
one, the workflow

1. changes the version in `package.json` and `README.md`, adds a line to the changelog and raises the last number of the
   version of this package, on a branch named `update/<version>`
2. runs everything that `CI` runs: the checks, the builds for Android and iOS, and the tests in an emulator and in a
   simulator
3. moves `main` to that commit, creates a release and publishes it to npm

If a step before the last one fails, `main` and npm stay as they are, and the workflow opens an issue with the label
`update-failed`. It tries that version again when the issue is closed. An update is published together with
everything else that is on `main`, so keep unfinished work on a branch.

To start it at once or for another version, open **Actions > Update React Native > Run workflow**. To prepare an update
on your computer:

```sh
node tools/update-react-native.js   # or with a version, such as 0.90.0
npm install
```

If only the last step failed, `main` already has the update. Create the release for its version by hand, or start the
`Publish` workflow for its tag if the release exists.

## Releasing

1. Describe the changes in `CHANGELOG.md` and commit them.
2. Raise the version. This creates a commit and a tag:

   ```sh
   npm version patch # or minor, major
   git push --follow-tags
   ```

3. Create a release for the new tag on GitHub.

The `Publish` workflow then runs the checks and publishes the package to npm. Releases that are marked as a pre-release
are published with the tag `next`.
