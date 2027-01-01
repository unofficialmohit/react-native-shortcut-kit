#!/bin/sh
# Presses the shortcuts of the built example app in a simulator without a window.
#
# Usage: tests/device/ios.sh <directory of the app>
#
# Uses the simulator in the environment variable SIMULATOR, or creates one and
# deletes it afterwards. The result, with a screenshot of the menu, is in
# build/ios-result.xcresult of this repository. If the test fails, build/ios-log
# tells whether iOS has ended the app, or has crash reports of it.
set -e
app="$1/ios/build/derived/Build/Products/Release-iphonesimulator/ShortcutKitExample.app"
cd "$(dirname "$0")/../.."
result=build/ios-result.xcresult
log=build/ios-log
rm -rf "$result" "$log"

save_log() {
  mkdir -p "$log"
  find ~/Library/Logs/DiagnosticReports -name 'ShortcutKitExam*.ips' -mmin -60 -exec cp {} "$log" \;
  xcrun simctl spawn "$simulator" log show --last 30m --style compact --predicate '
    process IN {"runningboardd", "SpringBoard"}
    AND eventMessage CONTAINS "ShortcutKitExample"
    AND eventMessage MATCHES[c] ".*(terminat|exit|crash|jetsam|kill).*"
  ' > "$log/system.txt"
}

finish() {
  if [ $? != 0 ]; then
    save_log || true
  fi
  if [ -z "$SIMULATOR" ]; then
    xcrun simctl delete "$simulator"
  fi
}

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
fi
trap finish EXIT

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
