import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { runMigrations } from './src/db/migrate';
import { Dashboard } from './src/screens/Dashboard';
import { CreateItem } from './src/screens/CreateItem';
import { colors, spacing, type as typeStyles } from './src/theme/tokens';

type AppState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'dashboard' }
  | { kind: 'create-item' };

const T = colors.light;

export default function App() {
  const [state, setState] = useState<AppState>({ kind: 'loading' });
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    runMigrations()
      .then(() => setState({ kind: 'dashboard' }))
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        setState({ kind: 'error', message });
      });
  }, []);

  if (state.kind === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={[typeStyles.body, styles.text, { color: T.fgMuted }]}>
          Initializing database…
        </Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  if (state.kind === 'error') {
    return (
      <View style={styles.center}>
        <Text style={[typeStyles.h2, { color: T.danger }]}>DB init failed</Text>
        <Text style={[typeStyles.bodyR, styles.errorBody, { color: T.fgMuted }]}>
          {state.message}
        </Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  if (state.kind === 'create-item') {
    return (
      <>
        <CreateItem
          onCancel={() => setState({ kind: 'dashboard' })}
          onCreated={() => {
            setRefreshKey((k) => k + 1);
            setState({ kind: 'dashboard' });
          }}
        />
        <StatusBar style="auto" />
      </>
    );
  }

  return (
    <>
      <Dashboard
        refreshKey={refreshKey}
        onAddItem={() => setState({ kind: 'create-item' })}
      />
      <StatusBar style="auto" />
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: T.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
  },
  text: {
    marginTop: spacing[3],
  },
  errorBody: {
    marginTop: spacing[2],
    textAlign: 'center',
  },
});
