#!/bin/sh
# Build phase of the app. Copies the shortcut icons into it.
set -e

# Xcode does not use the PATH of the terminal. These files are how React Native
# apps tell it where Node.js is.
for env_file in "$SRCROOT/.xcode.env" "$SRCROOT/.xcode.env.local"; do
  if [ -f "$env_file" ]; then
    . "$env_file"
  fi
done
if [ -z "$NODE_BINARY" ]; then
  PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
  NODE_BINARY="$(command -v node || true)"
fi
if [ -z "$NODE_BINARY" ]; then
  echo "error: Node.js was not found. Run this in the ios directory: echo \"export NODE_BINARY=\$(command -v node)\" > .xcode.env.local"
  exit 1
fi

# Looked up from the app, because package managers install packages in different places.
"$NODE_BINARY" -e '
  const [iosDirectory, output] = process.argv.slice(1);
  const script = require.resolve("react-native-shortcut-kit/link-icons", { paths: [iosDirectory] });
  require("node:child_process").execFileSync(process.execPath, [script, "ios", iosDirectory, output], { stdio: "inherit" });
' "$SRCROOT" "$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH"
