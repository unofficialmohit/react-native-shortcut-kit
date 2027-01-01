import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  canPinShortcuts,
  clearShortcuts,
  getInitialShortcut,
  getShortcuts,
  pinShortcut,
  setShortcuts,
  useShortcutListener,
  type Shortcut,
} from 'react-native-shortcut-kit';

// tests/device checks these titles, and what the app shows after a press.
const SHORTCUTS: Shortcut[] = [
  { id: 'chat', title: 'New chat', icon: 'chat', data: { screen: 'Chat' } },
  {
    id: 'cart',
    title: 'Open cart',
    subtitle: '3 items',
    icon: 'Shopping Cart',
    data: { screen: 'Cart', items: [1, 2, 3] },
  },
  // Needs no PNG.
  {
    id: 'search',
    title: 'Search',
    iosSymbol: 'magnifyingglass',
    androidSystemIcon: 'ic_menu_search',
  },
  // This PNG does not exist, so the system icons are used.
  {
    id: 'photo',
    title: 'Take photo',
    icon: 'missing',
    iosSystemIcon: 'capturePhoto',
    androidSystemIcon: 'ic_menu_camera',
  },
];

/** The same, with an image for the first one that is not in assets/shortcuts. */
const CHANGED_SHORTCUTS = SHORTCUTS.map((shortcut) =>
  shortcut.id === 'chat'
    ? { ...shortcut, androidImage: require('./assets/images/search.png') }
    : shortcut,
);

export default function App() {
  const [pressed, setPressed] = useState<string[]>([]);
  const [stored, setStored] = useState('');
  const [isListening, setIsListening] = useState(true);

  async function show() {
    const shortcuts = await getShortcuts();
    setStored(shortcuts.map(({ id }) => id).join(', ') || 'none');
  }

  async function set(shortcuts: Shortcut[]) {
    await setShortcuts(shortcuts);
    await show();
  }

  useEffect(() => {
    set(SHORTCUTS).catch((error) => setStored(String(error)));
  }, []);

  return (
    <View style={styles.screen}>
      <Text style={styles.text}>
        Started by: {getInitialShortcut()?.id ?? 'app icon'}
      </Text>
      <Text style={styles.text}>Pressed: {pressed.join(', ') || 'none'}</Text>
      <Text style={styles.text}>Stored: {stored}</Text>
      {isListening && (
        <Listener
          onPress={({ id, data }) =>
            setPressed((all) => [...all, `${id} ${JSON.stringify(data ?? {})}`])
          }
        />
      )}
      <Button title="Set shortcuts" onPress={() => set(SHORTCUTS)} />
      <Button title="Change icon" onPress={() => set(CHANGED_SHORTCUTS)} />
      <Button
        title="Clear shortcuts"
        onPress={() => clearShortcuts().then(show)}
      />
      <Button
        title={isListening ? 'Stop listening' : 'Start listening'}
        onPress={() => setIsListening(!isListening)}
      />
      {canPinShortcuts() && (
        <Button
          title="Pin to home screen"
          onPress={() => pinShortcut(SHORTCUTS[0]!)}
        />
      )}
    </View>
  );
}

function Listener({ onPress }: { onPress: (shortcut: Shortcut) => void }) {
  useShortcutListener(onPress);
  return null;
}

function Button({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable style={styles.button} onPress={onPress}>
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: 'white',
  },
  text: { fontSize: 18, color: 'black' },
  button: { padding: 14, borderRadius: 12, backgroundColor: '#3557ff' },
  buttonText: { fontSize: 16, color: 'white', textAlign: 'center' },
});
