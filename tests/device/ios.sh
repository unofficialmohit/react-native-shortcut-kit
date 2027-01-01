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

# A new simulator keeps the computer busy for minutes, and so does the compiler. Apps then
# take too long to start, and the test fails. So nothing else may run during the test.
wait_until_calm() {
  most=$(($(sysctl -n hw.ncpu) * 2))
  for _ in $(seq 60); do
    load=$(sysctl -n vm.loadavg | awk '{ print int($2) }')
    if [ "$load" -le "$most" ]; then break; fi
    sleep 10
  done
  echo "$(date +%T) The load is $load, and $most is fine"
}

run_xcode() {
  xcodebuild "$@" \
    -project tests/device/ios/ShortcutTests.xcodeproj \
    -scheme ShortcutTests \
    -destination "id=$simulator" \
    -derivedDataPath build/ios-tests
}

echo "Building the test"
run_xcode build-for-testing -quiet
echo "Starting the simulator"
xcrun simctl bootstatus "$simulator" -b > /dev/null
wait_until_calm
echo "Installing the app"
xcrun simctl install "$simulator" "$app"
# The first start of an app is the slowest.
xcrun simctl launch "$simulator" org.reactjs.native.example.ShortcutKitExample
wait_until_calm
echo "Pressing the shortcuts"
run_xcode test-without-building -resultBundlePath "$result" -collect-test-diagnostics never
echo "The shortcuts work"
