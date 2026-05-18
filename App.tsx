import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import NfcManager, { NfcEvents, type TagEvent } from 'react-native-nfc-manager';
import { runMigrations } from './src/db/migrate';
import { handleScan } from './src/lib/nfc';
import { Dashboard } from './src/screens/Dashboard';
import { CreateItem } from './src/screens/CreateItem';
import { EditItem } from './src/screens/EditItem';
import { ManageLabels } from './src/screens/ManageLabels';
import { RegisterTag } from './src/screens/RegisterTag';
import { GlobalSettings } from './src/screens/GlobalSettings';
import { ManageNFCTags } from './src/screens/ManageNFCTags';
import { ListDetail } from './src/screens/ListDetail';
import { ItemDetail } from './src/screens/ItemDetail';
import { WidgetStubScreen } from './src/screens/WidgetStubScreen';
import { colors, spacing, type as typeStyles } from './src/theme/tokens';
import type { EntryId } from './src/components/picker/PickerEntries';

// Routes that can sit on the navigation stack. Boot states (loading/error)
// are separate — they don't participate in back navigation.
type Route =
  | { kind: 'dashboard' }
  | { kind: 'create-item'; entryId: EntryId; initialName?: string }
  | { kind: 'edit-item'; itemId: string }
  | { kind: 'register-tag'; prefilledUid?: string }
  | { kind: 'global-settings' }
  | { kind: 'manage-tags' }
  | { kind: 'manage-labels'; typeName: string }
  | { kind: 'list-detail'; listId: string }
  | { kind: 'item-detail'; itemId: string }
  | { kind: 'widget-stub' };

type AppState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready' };

const T = colors.light;
const ROOT_ROUTE: Route = { kind: 'dashboard' };
// Same UID inside this window prompts a confirm before logging again.
// Tunable in testing per the S6 prompt.
const SCAN_DEDUP_WINDOW_MS = 5000;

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

  // Per-UID timestamp of the last scan attempt (any outcome, including
  // cancels). Lives in a ref so updates don't re-render and so the value
  // stays stable across the runScan call's awaits.
  const lastScanRef = useRef(new Map<string, number>());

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

  // App-level scan funnel. CONTEXT.md §2 — every trigger source (live NFC,
  // dev sim button, future webhooks) lands here so the alert flow + dedup
  // are consistent regardless of which screen is mounted. handleScan() does
  // the lookup; this wraps it with UI: the 5s same-UID confirm, the alerts
  // for unbound/archived/orphan/no-behavior, and the refreshKey bump that
  // makes the Dashboard re-fetch when next mounted.
  const runScan = useCallback(async (uid: string) => {
    const now = Date.now();
    const lastScan = lastScanRef.current.get(uid);

    if (lastScan !== undefined && now - lastScan < SCAN_DEDUP_WINDOW_MS) {
      const secondsAgo = Math.max(1, Math.round((now - lastScan) / 1000));
      const confirmed = await new Promise<boolean>((resolve) => {
        Alert.alert(
          `Same tag ${secondsAgo}s ago`,
          'Log this scan too?',
          [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Log again', onPress: () => resolve(true) },
          ],
          { cancelable: true, onDismiss: () => resolve(false) }
        );
      });
      // Slide the window forward on every attempt (confirm or cancel) so
      // rapid repeat-tapping keeps the prompt up rather than escaping it.
      lastScanRef.current.set(uid, Date.now());
      if (!confirmed) return;
    } else {
      lastScanRef.current.set(uid, now);
    }

    try {
      const result = await handleScan(uid);
      switch (result.kind) {
        case 'logged':
          setRefreshKey((k) => k + 1);
          return;
        case 'unbound':
          Alert.alert(
            'Tag not registered',
            `UID ${uid} isn't bound to any item. Register it now?`,
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Register',
                onPress: () => push({ kind: 'register-tag', prefilledUid: uid }),
              },
            ]
          );
          return;
        case 'archived':
          Alert.alert(
            'Item archived',
            `"${result.item.name}" is archived. Unarchive it before logging.`
          );
          return;
        case 'orphan':
          Alert.alert(
            'Orphaned tag',
            'This tag points to an item that no longer exists. Re-register it.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Re-register',
                onPress: () => push({ kind: 'register-tag', prefilledUid: uid }),
              },
            ]
          );
          return;
        case 'no-behavior':
          Alert.alert(
            'No behavior',
            `"${result.item.name}" has no behaviors set. Edit the item first.`
          );
          return;
        case 'rejected':
          Alert.alert(
            'Scan not logged',
            `"${result.item.name}" tap rejected (${result.reason}).`
          );
          return;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      Alert.alert('Scan failed', msg);
    }
  }, []);

  // Single dispatcher for any tag-detected source (live NFC foreground, cold-
  // start, dev sim button). Routes the UID based on the active screen:
  //   - register-tag open → replace the route's prefilledUid (RegisterTag's
  //     prefilledUid useEffect will sync the input + show "Tag UID updated")
  //   - anywhere else → runScan (the alert-driven log path)
  // Both live NFC and the dev sim funnel through here so they're behaviorally
  // identical — that's the A/B parity from the S6 prompt.
  const onTagDetected = useCallback(
    (uid: string) => {
      const top = stackRef.current[stackRef.current.length - 1];
      if (top.kind === 'register-tag') {
        setStack((s) => {
          const next = [...s];
          next[next.length - 1] = { kind: 'register-tag', prefilledUid: uid };
          return next;
        });
        return;
      }
      runScan(uid);
    },
    [runScan]
  );

  // Mirror onTagDetected into a ref so the NFC event listener (registered
  // once on boot=ready) always calls the latest version without needing
  // unregister/re-register on every callback identity change.
  const onTagDetectedRef = useRef(onTagDetected);
  onTagDetectedRef.current = onTagDetected;

  // Live NFC. CONTEXT.md §2 — every trigger source funnels into the same
  // path. Foreground listener handles taps while the app is open; cold-start
  // path handles the case where the OS launched us via NFC intent (the Expo
  // plugin set up the AndroidManifest intent filters at prebuild time).
  useEffect(() => {
    if (boot.kind !== 'ready') return;
    let active = true;

    (async () => {
      try {
        const supported = await NfcManager.isSupported();
        if (!supported || !active) return;

        await NfcManager.start();
        if (!active) return;

        // Listener first so we don't miss an event between register and the
        // listener being installed.
        NfcManager.setEventListener(
          NfcEvents.DiscoverTag,
          (tag: TagEvent | null) => {
            if (tag?.id) onTagDetectedRef.current(String(tag.id));
          }
        );
        await NfcManager.registerTagEvent();

        // Cold-start: app was launched by tapping a tag with the app closed.
        const launchTag = await NfcManager.getLaunchTagEvent();
        if (active && launchTag?.id) {
          onTagDetectedRef.current(String(launchTag.id));
        }
      } catch (err: unknown) {
        // NFC disabled / not supported / permission missing — log and
        // continue. Sim scan still works; live just won't fire.
        const msg = err instanceof Error ? err.message : String(err);
        console.warn('[NFC] init failed:', msg);
      }
    })();

    return () => {
      active = false;
      NfcManager.setEventListener(NfcEvents.DiscoverTag, null);
      NfcManager.unregisterTagEvent().catch(() => {
        // Was never registered (NFC unsupported / disabled) — ignore.
      });
    };
  }, [boot.kind]);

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
          onNewItem={(entryId, initialName) =>
            push({ kind: 'create-item', entryId, initialName })
          }
          onRegisterTag={(prefilledUid) =>
            push({ kind: 'register-tag', prefilledUid })
          }
          onSimScan={onTagDetected}
          onOpenGlobalSettings={() => push({ kind: 'global-settings' })}
          onOpenList={(id) => push({ kind: 'list-detail', listId: id })}
          onOpenItem={(id) => push({ kind: 'item-detail', itemId: id })}
          onEdit={(id) => push({ kind: 'edit-item', itemId: id })}
          onPickView={(id) => {
            if (id === 'practice-widget') push({ kind: 'widget-stub' });
          }}
        />
      );
      break;
    case 'create-item':
      screen = (
        <CreateItem
          entryId={current.entryId}
          initialName={current.initialName}
          onCancel={back}
          onCreated={() => {
            setRefreshKey((k) => k + 1);
            back();
          }}
        />
      );
      break;
    case 'edit-item':
      screen = (
        <EditItem
          itemId={current.itemId}
          onBack={back}
          onSaved={() => {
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
          onOpenManageLabels={(typeName) =>
            push({ kind: 'manage-labels', typeName })
          }
        />
      );
      break;
    case 'manage-labels':
      screen = (
        <ManageLabels typeName={current.typeName} onBack={back} />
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
    case 'list-detail':
      screen = (
        <ListDetail
          listId={current.listId}
          onBack={back}
          onOpenList={(id) => push({ kind: 'list-detail', listId: id })}
          onOpenItem={(id) => push({ kind: 'item-detail', itemId: id })}
          onEdit={(id) => push({ kind: 'edit-item', itemId: id })}
          onRefresh={() => setRefreshKey((k) => k + 1)}
        />
      );
      break;
    case 'item-detail':
      screen = (
        <ItemDetail
          itemId={current.itemId}
          onBack={back}
          onOpenList={(id) => push({ kind: 'list-detail', listId: id })}
          onEdit={(id) => push({ kind: 'edit-item', itemId: id })}
        />
      );
      break;
    case 'widget-stub':
      screen = <WidgetStubScreen onBack={back} />;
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
