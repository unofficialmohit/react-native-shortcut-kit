module.exports = {
  dependency: {
    platforms: {
      android: {},
      ios: {
        // `pod install` adds this to the app. Package.swift has no such setting,
        // so scripts/spm-plugin.js does the same for Swift Package Manager.
        scriptPhases: [
          {
            name: '[react-native-shortcut-kit] Link shortcut icons',
            path: './scripts/ios-link-icons.sh',
            execution_position: 'after_compile',
            always_out_of_date: '1',
          },
        ],
      },
    },
  },
};
