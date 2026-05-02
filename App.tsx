import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { runMigrations } from './src/db/migrate';

type DbStatus =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'error'; message: string };

export default function App() {
  const [status, setStatus] = useState<DbStatus>({ kind: 'loading' });

  useEffect(() => {
    runMigrations()
      .then(() => setStatus({ kind: 'ready' }))
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        setStatus({ kind: 'error', message });
      });
  }, []);

  return (
    <View style={styles.container}>
      {status.kind === 'loading' && (
        <>
          <ActivityIndicator />
          <Text style={styles.text}>Initializing database…</Text>
        </>
      )}
      {status.kind === 'ready' && <Text style={styles.text}>DB ready</Text>}
      {status.kind === 'error' && (
        <>
          <Text style={styles.errorTitle}>DB init failed</Text>
          <Text style={styles.errorBody}>{status.message}</Text>
        </>
      )}
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  text: {
    marginTop: 12,
    fontSize: 16,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#b00020',
    marginBottom: 8,
  },
  errorBody: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
  },
});
