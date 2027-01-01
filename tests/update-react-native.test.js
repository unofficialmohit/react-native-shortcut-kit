const {
  compareVersions,
  updateChangelog,
  updateManifest,
  updateReadme,
} = require('../tools/update-react-native');

test('compares versions by number', () => {
  expect(compareVersions('0.100.0', '0.89.1')).toBeGreaterThan(0);
  expect(compareVersions('0.89.1', '0.89.10')).toBeLessThan(0);
  expect(compareVersions('1.0.0', '1.0.0')).toBe(0);
});

test('raises the last number of the version', () => {
  const manifest = {
    name: 'react-native-shortcut-kit',
    version: '0.1.9',
    devDependencies: { jest: '^29.7.0', 'react-native': '0.89.1' },
  };
  const reactNative = {
    version: '0.90.0',
    peerDependencies: { react: '^19.4.0', '@types/react': '^19.2.0' },
  };
  expect(updateManifest(manifest, reactNative)).toEqual({
    name: 'react-native-shortcut-kit',
    version: '0.1.10',
    devDependencies: {
      '@react-native/babel-preset': '0.90.0',
      '@types/react': '^19.2.0',
      jest: '^29.7.0',
      react: '19.4.0',
      'react-native': '0.90.0',
    },
  });
});

test('puts the new version on top of the changelog', () => {
  expect(
    updateChangelog('# Changelog\n\n## 0.1.0\n\nFirst.\n', '0.1.1', '0.90.0'),
  ).toBe(
    '# Changelog\n\n## 0.1.1\n\n- Tested with React Native 0.90.0\n\n## 0.1.0\n\nFirst.\n',
  );
});

test('changes the version in the README, or says that it cannot', () => {
  expect(
    updateReadme('- Tested with React Native 0.89.1', '0.89.1', '0.90.0'),
  ).toBe('- Tested with React Native 0.90.0');
  expect(() => updateReadme('', '0.89.1', '0.90.0')).toThrow('README.md');
});
