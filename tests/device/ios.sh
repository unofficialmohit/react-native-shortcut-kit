#!/bin/sh
# Presses the shortcuts of the built example app in a simulator without a window.
#
# Usage: tests/device/ios.sh <directory of the app>
#
# Uses the simulator in the environment variable SIMULATOR, or creates one and
# deletes it afterwards. The result, with a screenshot of the menu, is in
# build/ios-result.xcresult of this repository.
set -e
app="$1/ios/build/derived/Build/Products/Release-iphonesimulator/ShortcutKitExample.app"
cd "$(dirname "$0")/../.."
result=build/ios-result.xcresult
rm -rf "$result"

simulator=$SIMULATOR
if [ -z "$simulator" ]; then
  # An iPhone that the newest version of iOS supports.
  simulator=$(node -e '
    const { execFileSync } = require("node:child_process");
    const simctl = (...args) => execFileSync("xcrun", ["simctl", ...args], { encoding: "utf8" });
    const { runtimes } = JSON.parse(simctl("list", "-j", "runtimes", "available"));
    const [newest] = runtimes
      .filter(({ platform }) => platform === "iOS")
      .sort((a, b) => b.version.localeCompare(a.version, "en", { numeric: true }));
    const phone = newest.supportedDeviceTypes.find(({ productFamily }) => productFamily === "iPhone");
    console.log(simctl("create", "shortcut-kit-test", phone.identifier, newest.identifier).trim());
  ')
  trap 'xcrun simctl delete "$simulator"' EXIT
fi

run_xcode() {
  xcodebuild "$@" \
    -project tests/device/ios/ShortcutTests.xcodeproj \
    -scheme ShortcutTests \
    -destination "id=$simulator" \
    -derivedDataPath build/ios-tests
}

# First, because compiling makes the start of the simulator and of the app even slower.
echo "Building the test"
run_xcode build-for-testing -quiet
echo "Starting the simulator"
xcrun simctl bootstatus "$simulator" -b > /dev/null
echo "Installing the app"
xcrun simctl install "$simulator" "$app"
echo "Pressing the shortcuts"
run_xcode test-without-building -resultBundlePath "$result" -collect-test-diagnostics never
echo "The shortcuts work"
