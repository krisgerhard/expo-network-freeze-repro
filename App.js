import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Network from 'expo-network';

export default function App() {
  const [entries, setEntries] = useState([]);
  const idRef = useRef(0);

  const push = (src, s) =>
    setEntries(prev => [
      {
        id: idRef.current++,
        t: new Date().toISOString().slice(11, 23),
        src,
        text: `${s.type} connected=${s.isConnected} reachable=${s.isInternetReachable}`,
        offline: s.isInternetReachable === false,
      },
      ...prev,
    ]);

  useEffect(() => {
    const sub = Network.addNetworkStateListener(s => push('EVT ', s));
    const poll = setInterval(
      () => Network.getNetworkStateAsync().then(s => push('POLL', s)),
      3000,
    );
    Network.getNetworkStateAsync().then(s => push('INIT', s));
    return () => {
      sub.remove();
      clearInterval(poll);
    };
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Text style={styles.title}>expo-network freeze repro</Text>
      <Text style={styles.hint}>
        EVT = onNetworkStateChanged (what useNetworkState sees){'\n'}
        POLL = getNetworkStateAsync() every 3s (ground truth){'\n'}
        BUG = newest EVT says reachable=false while POLLs above it say true
      </Text>
      <Pressable
        style={styles.button}
        onPress={() => Network.getNetworkStateAsync().then(s => push('TAP ', s))}
      >
        <Text style={styles.buttonText}>Query getNetworkStateAsync() now</Text>
      </Pressable>
      <FlatList
        data={entries}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <Text
            style={[
              styles.row,
              item.src === 'EVT ' && styles.evt,
              item.offline && styles.offline,
            ]}
          >
            {item.t} [{item.src}] {item.text}
          </Text>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#111', paddingTop: 64, paddingHorizontal: 12 },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  hint: { color: '#999', fontSize: 12, marginBottom: 12 },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  row: { color: '#7dd3a0', fontFamily: 'monospace', fontSize: 11, paddingVertical: 1 },
  evt: { fontWeight: '700', color: '#8ab4f8' },
  offline: { color: '#f87171' },
});
