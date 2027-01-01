---
pageType: home
title: react-native-shortcut-kit
titleSuffix: App shortcuts without native code
description: App icon shortcuts for React Native on Android and iOS. Icons come from a folder of PNGs, without changes to native code.

hero:
  name: App shortcuts without touching native code
  tagline: The menu that opens when you hold your app icon, for React Native on Android and iOS. Put PNGs into a folder, and write only JavaScript.
  actions:
    - theme: brand
      text: Get started
      link: /guide/installation
    - theme: alt
      text: Compare
      link: /comparison

features:
  - title: No native changes
    details: Nothing to add to AppDelegate, MainActivity, Info.plist, the manifest or the Xcode project. Expo is not needed.
    icon: code
    link: /guide/installation
  - title: Icons from a folder
    details: PNGs in assets/shortcuts become part of the app when Gradle or Xcode builds it, in all the sizes it needs.
    icon: image
    link: /guide/icons
  - title: System icons with types
    details: SF Symbols, 29 icons of iOS and 99 of Android. Your editor completes the names, and a typo is an error.
    icon: label
    link: /guide/system-icons
  - title: New icons at runtime
    details: Android can show an image from the web, a file or base64, such as the photo of the user, without a new build.
    icon: smartphone
    link: /guide/runtime-icons
  - title: No press gets lost
    details: A press that starts the app waits until your code listens, for example after the user has logged in.
    icon: inbox
    link: /guide/presses
  - title: Follows React Native
    details: Each new version of React Native is tested on both platforms, and then released as a new version of this package.
    icon: reload
    link: /guide/versions

showcase:
  title: One folder, one call, one hook.
  text: Save chat.png in assets/shortcuts and name it in your code. The build adds it to both apps, and the hook tells you what was pressed.
  link: /guide/first-shortcut
  linkText: Your first shortcut, step by step

banner:
  title: Already using another package?
  text: See what differs from expo-quick-actions and three more, how each one adds icons, and when another one fits better.
  link: /comparison
  linkText: Read the comparison
---
