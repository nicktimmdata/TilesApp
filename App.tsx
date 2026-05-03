import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { runMigrations } from './src/db/migrate';
import { Dashboard } from './src/screens/Dashboard';
import { CreateItem } from './src/screens/CreateItem';
import { RegisterTag } from './src/screens/RegisterTag';
import { GlobalSettings } from './src/screens/GlobalSettings';
import { ManageNFCTags } from './src/screens/ManageNFCTags';
import { colors, spacing, type as typeStyles } from './src/theme/tokens';

// Routes that can sit on the navigation stack. Boot states (loading/error)
// are separate — they don't participate in back navigation.
type Route =
  | { kind: 'dashboard' }
  | { kind: 'create-item' }
  | { kind: 'register-tag'; prefilledUid?: string }
  | { kind: 'global-settings' }
  | { kind: 'manage-tags' };

type AppState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready' };

const T = colors.light;
const ROOT_ROUTE: Route = { kind: 'dashboard' };

export default function App() {
  const [boot, setBoot] = useState<AppState>({ kind: 'loading' });
  // Stack — last entry is the visible screen. Push to navigate forward,
  // pop on back. Dashboard is the always-present root.
  const [stack, setStack] = useState<Route[]>([ROOT_ROUTE]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Mirror the stack into a ref so the BackHandler listener (mounted once)
  // can read the current depth synchronously without re-subscribing.
  const stackRef = useRef(stack);
  stackRef.current = stack;

  useEffect(() => {
    runMigrations()
      .then(() => setBoot({ kind: 'ready' }))
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        setBoot({ kind: 'error', message });
      });
  }, []);

  // Android hardware back: pop the stack if there's somewhere to go back to.
  // Modals (drawer, context menu) handle their own back via Modal.onRequestClose
  // and run BEFORE this listener, so opening one and pressing back closes it
  // without affecting the stack.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stackRef.current.length > 1) {
        setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
        return true;
      }
      return false; // root → let default (exit app) happen
    });
    return () => sub.remove();
  }, []);

  function push(route: Route) {
    setStack((s) => [...s, route]);
  }
  function back() {
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  }
  function resetToRoot() {
    setStack([ROOT_ROUTE]);
  }

  if (boot.kind === 'loading') {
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

  if (boot.kind === 'error') {
    return (
      <View style={styles.center}>
        <Text style={[typeStyles.h2, { color: T.danger }]}>DB init failed</Text>
        <Text style={[typeStyles.bodyR, styles.errorBody, { color: T.fgMuted }]}>
          {boot.message}
        </Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  const current = stack[stack.length - 1];

  let screen: React.ReactNode;
  switch (current.kind) {
    case 'dashboard':
      screen = (
        <Dashboard
          refreshKey={refreshKey}
          onNewItem={() => push({ kind: 'create-item' })}
          onRegisterTag={(prefilledUid) =>
            push({ kind: 'register-tag', prefilledUid })
          }
          onScanLogged={() => setRefreshKey((k) => k + 1)}
          onOpenGlobalSettings={() => push({ kind: 'global-settings' })}
        />
      );
      break;
    case 'create-item':
      screen = (
        <CreateItem
          onCancel={back}
          onCreated={() => {
            setRefreshKey((k) => k + 1);
            back();
          }}
        />
      );
      break;
    case 'register-tag':
      screen = (
        <RegisterTag
          prefilledUid={current.prefilledUid}
          onCancel={back}
          onRegistered={() => {
            setRefreshKey((k) => k + 1);
            back();
          }}
        />
      );
      break;
    case 'global-settings':
      screen = (
        <GlobalSettings
          onBack={back}
          onOpenManageTags={() => push({ kind: 'manage-tags' })}
        />
      );
      break;
    case 'manage-tags':
      screen = (
        <ManageNFCTags
          onBack={back}
          onAddTag={() => push({ kind: 'register-tag' })}
          onEditTag={(uid) => push({ kind: 'register-tag', prefilledUid: uid })}
        />
      );
      break;
  }

  // resetToRoot is reserved for cases where the stack should snap home (e.g.
  // drawer view-pick from a deeply nested screen). Keep it referenced so it
  // doesn't get tree-shaken away while only the dashboard view exists.
  void resetToRoot;

  return (
    <>
      {screen}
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
