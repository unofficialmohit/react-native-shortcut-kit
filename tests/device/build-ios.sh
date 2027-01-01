#!/bin/sh
# Builds the app that tools/create-app.js has created, for the simulator.
#
# Usage: tests/device/build-ios.sh <pods|spm> <directory of the app>
set -e
cd "$2/ios"
rm -rf build/derived

if [ "$1" = spm ]; then
  npx react-native spm add --deintegrate --yes
  project="-project ShortcutKitExample.xcodeproj"
else
  pod install
  project="-workspace ShortcutKitExample.xcworkspace"
fi

# shellcheck disable=SC2086
xcodebuild build $project \
  -scheme ShortcutKitExample \
  -configuration Release \
  -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath build/derived \
  ARCHS="$(uname -m)" \
  CODE_SIGNING_ALLOWED=NO \
  -quiet
