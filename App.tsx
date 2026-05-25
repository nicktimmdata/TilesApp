import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import NfcManager, { NfcEvents, type TagEvent } from 'react-native-nfc-manager';
import { runMigrations } from './src/db/migrate';
import { handleScan } from './src/lib/nfc';
import { Landing } from './src/screens/Landing';
import { ModulePlaceholder } from './src/screens/ModulePlaceholder';
import { CreateItemScreen } from './src/screens/CreateItemScreen';
import { ManageLabels } from './src/screens/ManageLabels';
import { RegisterTag } from './src/screens/RegisterTag';
import { GlobalSettings } from './src/screens/GlobalSettings';
import { ManageNFCTags } from './src/screens/ManageNFCTags';
import { ListDetail } from './src/screens/ListDetail';
import { ItemDetail } from './src/screens/ItemDetail';
import { CustomRecurrenceScreen } from './src/screens/CustomRecurrenceScreen';
import { LogFieldsBuilder } from './src/screens/LogFieldsBuilder';
import { WidgetStubScreen } from './src/screens/WidgetStubScreen';
import { ActivityLog } from './src/screens/ActivityLog';
import { ItemHistory } from './src/screens/ItemHistory';
import { GoalsBreakdown } from './src/screens/GoalsBreakdown';
import { DrawerSheet } from './src/components/drawer/DrawerSheet';
import { IdentitySlot } from './src/components/drawer/IdentitySlot';
import { MyDashboardsSection } from './src/components/drawer/MyDashboardsSection';
import { ModulesSection } from './src/components/drawer/ModulesSection';
import { FooterGearRow } from './src/components/drawer/FooterGearRow';
import { applyDrawerOpen } from './src/components/drawer/coMountRule';
import { PerLogFieldsSheet } from './src/components/forms/PerLogFieldsSheet';
import { PickerSheet } from './src/components/picker/PickerSheet';
import type { EntryId } from './src/components/picker/PickerEntries';
import type { ModuleId } from './src/lib/moduleNav';
import { resolveLogFields } from './src/lib/logFieldsResolve';
import type { LogTapInput } from './src/lib/tapLog';
import type { Item, LogFieldDef, RecordActionFieldInput } from './src/types';
import { colors, spacing, type as typeStyles } from './src/theme/tokens';

// Route stack lives last-on-top. Landing is the always-present root.
// 'module-placeholder' shares one route for the 5 stubbed module surfaces
// (Pinned/Calendar/Inbox/Notes/Lists) per M1-S6.12 locked answer #2.
type Route =
  | { kind: 'landing' }
  | { kind: 'module-placeholder'; moduleId: ModuleId }
  | { kind: 'create-item'; entryId: EntryId; initialName?: string }
  | { kind: 'edit-item'; itemId: string }
  | { kind: 'register-tag'; prefilledUid?: string }
  | { kind: 'global-settings' }
  | { kind: 'manage-tags' }
  | { kind: 'manage-labels'; typeName: string }
  | { kind: 'list-detail'; listId: string }
  | { kind: 'item-detail'; itemId: string }
  | { kind: 'widget-stub' }
  | { kind: 'custom-recurrence'; initial?: import('./src/types').RuleObj; slots: import('./src/types').Slot[]; onSave: (rules: import('./src/types').RuleObj[]) => void }
  | { kind: 'log-fields-builder'; itemId: string; itemName: string }
  | { kind: 'activity-log' }
  | { kind: 'goals-breakdown'; itemId: string; goalId?: string }
  | { kind: 'item-history'; itemId: string; itemName?: string };

type AppState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready' };

const T = colors.light;
const ROOT_ROUTE: Route = { kind: 'landing' };
// Same UID inside this window prompts a confirm before logging again.
const SCAN_DEDUP_WINDOW_MS = 5000;

export default function App() {
  const [boot, setBoot] = useState<AppState>({ kind: 'loading' });
  const [stack, setStack] = useState<Route[]>([ROOT_ROUTE]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  // dec-0024 key_lock #7: tap on per-log-fields item w/ non-empty tracked_properties
  // → prompt sheet. tapLog awaits `resolve(rows | null)`; null = cancel tap.
  const [logFieldsPrompt, setLogFieldsPrompt] = useState<{
    itemName: string;
    fields: LogFieldDef[];
    resolve: (rows: RecordActionFieldInput[] | null) => void;
  } | null>(null);

  // Mirror stack into a ref so single-mount listeners read current depth
  // synchronously without re-subscribing on every change.
  const stackRef = useRef(stack);
  stackRef.current = stack;

  // Per-UID timestamp of the last scan attempt. Lives in a ref so updates
  // don't re-render and the value stays stable across the runScan call.
  const lastScanRef = useRef(new Map<string, number>());

  useEffect(() => {
    runMigrations()
      .then(() => setBoot({ kind: 'ready' }))
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        setBoot({ kind: 'error', message });
      });
  }, []);

  // Android hardware back: drawer + picker handle their own dismiss via
  // Modal.onRequestClose BEFORE this fires. Falls through to stack-pop.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stackRef.current.length > 1) {
        setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
        return true;
      }
      return false;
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

  // M1-S6.12-prep §5: drawer-open auto-dismisses picker. React batches both
  // setState calls; animations overlap (no waiting for picker slide-down).
  // Rule lives in coMountRule.applyDrawerOpen — unit-tested independently.
  const openDrawer = useCallback(() => {
    setPickerVisible((pv) => {
      const next = applyDrawerOpen({ pickerVisible: pv, drawerOpen: false });
      return next.pickerVisible;
    });
    setDrawerOpen(true);
  }, []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const openPicker = useCallback(() => setPickerVisible(true), []);

  const handlePickerPick = useCallback(
    (entryId: EntryId, typedName: string) => {
      setPickerVisible(false);
      push({
        kind: 'create-item',
        entryId,
        initialName: typedName.trim() || undefined,
      });
    },
    []
  );

  const handlePickerRegisterTag = useCallback(() => {
    setPickerVisible(false);
    push({ kind: 'register-tag' });
  }, []);

  const handleDrawerPickHome = useCallback(() => {
    closeDrawer();
    resetToRoot();
  }, [closeDrawer]);

  // Today content lives on Landing's Today tile per locked answer #1.
  // Other modules → placeholder per locked answer #2.
  const handleDrawerPickModule = useCallback(
    (id: ModuleId) => {
      closeDrawer();
      if (id === 'today') {
        resetToRoot();
        return;
      }
      push({ kind: 'module-placeholder', moduleId: id });
    },
    [closeDrawer]
  );

  const handleDrawerOpenSettings = useCallback(() => {
    closeDrawer();
    push({ kind: 'global-settings' });
  }, [closeDrawer]);

  // Pre-write prompt for per-log-fields taps. Resolves with the rows the user
  // entered (appended to recordAction by tapLog) or null (cancel the tap).
  // Empty fields → resolve([]) defensively; tapLog gates on tracked.length>0
  // upstream, but a race (deleted pds) could land us here with zero.
  const promptForFields = useCallback<NonNullable<LogTapInput['promptForFields']>>(
    (item: Item, _trackedPds: string[]) => {
      return new Promise<RecordActionFieldInput[] | null>(async (resolve) => {
        const fields = await resolveLogFields(item.id);
        if (fields.length === 0) {
          resolve([]);
          return;
        }
        setLogFieldsPrompt({ itemName: item.name, fields, resolve });
      });
    },
    []
  );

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
      lastScanRef.current.set(uid, Date.now());
      if (!confirmed) return;
    } else {
      lastScanRef.current.set(uid, now);
    }

    try {
      const result = await handleScan(uid, { promptForFields });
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
  }, [promptForFields]);

  // Single dispatcher for any tag-detected source (live NFC, cold-start).
  // Routes UID based on active screen: register-tag prefill update, else scan.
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

  const onTagDetectedRef = useRef(onTagDetected);
  onTagDetectedRef.current = onTagDetected;

  useEffect(() => {
    if (boot.kind !== 'ready') return;
    let active = true;

    (async () => {
      try {
        const supported = await NfcManager.isSupported();
        if (!supported || !active) return;

        await NfcManager.start();
        if (!active) return;

        NfcManager.setEventListener(
          NfcEvents.DiscoverTag,
          (tag: TagEvent | null) => {
            if (tag?.id) onTagDetectedRef.current(String(tag.id));
          }
        );
        await NfcManager.registerTagEvent();

        const launchTag = await NfcManager.getLaunchTagEvent();
        if (active && launchTag?.id) {
          onTagDetectedRef.current(String(launchTag.id));
        }
      } catch (err: unknown) {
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
  const drawerHomeActive = current.kind === 'landing';
  const drawerActiveModule: ModuleId | undefined =
    current.kind === 'module-placeholder' ? current.moduleId : undefined;

  function renderRoute(route: Route): React.ReactNode {
    switch (route.kind) {
      case 'landing':
        return (
          <Landing
            refreshKey={refreshKey}
            onOpenDrawer={openDrawer}
            onOpenPicker={openPicker}
            onOpenItem={(id) => push({ kind: 'item-detail', itemId: id })}
            onOpenList={(id) => push({ kind: 'list-detail', listId: id })}
            onEdit={(id) => push({ kind: 'edit-item', itemId: id })}
            onOpenModule={(id) =>
              push({ kind: 'module-placeholder', moduleId: id })
            }
            promptForFields={promptForFields}
          />
        );
      case 'module-placeholder':
        return (
          <ModulePlaceholder
            moduleId={route.moduleId}
            onMenu={openDrawer}
            onBack={back}
          />
        );
      case 'create-item':
        return (
          <CreateItemScreen
            mode="new"
            entryId={route.entryId}
            initialName={route.initialName}
            onCancel={back}
            onCreated={() => {
              setRefreshKey((k) => k + 1);
              back();
            }}
            onCustomRecurrence={(slots, initial, onSave) =>
              push({ kind: 'custom-recurrence', slots, initial, onSave })
            }
          />
        );
      case 'edit-item':
        return (
          <CreateItemScreen
            mode="edit"
            itemId={route.itemId}
            onBack={back}
            onSaved={() => {
              setRefreshKey((k) => k + 1);
              back();
            }}
            onOpenLogFields={(itemId, itemName) =>
              push({ kind: 'log-fields-builder', itemId, itemName })
            }
          />
        );
      case 'register-tag':
        return (
          <RegisterTag
            prefilledUid={route.prefilledUid}
            onCancel={back}
            onRegistered={() => {
              setRefreshKey((k) => k + 1);
              back();
            }}
          />
        );
      case 'global-settings':
        return (
          <GlobalSettings
            onBack={back}
            onOpenManageTags={() => push({ kind: 'manage-tags' })}
            onOpenManageLabels={(typeName) =>
              push({ kind: 'manage-labels', typeName })
            }
            onOpenWidgetStub={() => push({ kind: 'widget-stub' })}
            onOpenActivityLog={() => push({ kind: 'activity-log' })}
          />
        );
      case 'manage-labels':
        return <ManageLabels typeName={route.typeName} onBack={back} />;
      case 'manage-tags':
        return (
          <ManageNFCTags
            onBack={back}
            onAddTag={() => push({ kind: 'register-tag' })}
            onEditTag={(uid) => push({ kind: 'register-tag', prefilledUid: uid })}
          />
        );
      case 'list-detail':
        return (
          <ListDetail
            listId={route.listId}
            onBack={back}
            onOpenList={(id) => push({ kind: 'list-detail', listId: id })}
            onOpenItem={(id) => push({ kind: 'item-detail', itemId: id })}
            onEdit={(id) => push({ kind: 'edit-item', itemId: id })}
            onRefresh={() => setRefreshKey((k) => k + 1)}
            promptForFields={promptForFields}
          />
        );
      case 'item-detail':
        return (
          <ItemDetail
            itemId={route.itemId}
            onBack={back}
            onOpenList={(id) => push({ kind: 'list-detail', listId: id })}
            onEdit={(id) => push({ kind: 'edit-item', itemId: id })}
            onOpenGoalsBreakdown={(itemId, goalId) =>
              push({ kind: 'goals-breakdown', itemId, goalId })
            }
            onOpenHistory={(id, name) => push({ kind: 'item-history', itemId: id, itemName: name })}
            refreshKey={refreshKey}
            promptForFields={promptForFields}
          />
        );
      case 'widget-stub':
        return <WidgetStubScreen onBack={back} />;
      case 'activity-log':
        return <ActivityLog onBack={back} />;
      case 'custom-recurrence':
        return (
          <CustomRecurrenceScreen
            initial={route.initial}
            slots={route.slots}
            onCancel={back}
            onSave={(rules) => { route.onSave(rules); back(); }}
          />
        );
      case 'log-fields-builder':
        return (
          <LogFieldsBuilder
            mode="edit"
            itemId={route.itemId}
            itemName={route.itemName}
            onBack={back}
            onSaved={() => {
              setRefreshKey((k) => k + 1);
              back();
            }}
          />
        );
      case 'goals-breakdown':
        return (
          <GoalsBreakdown
            itemId={route.itemId}
            goalId={route.goalId}
            onBack={() => {
              // Goals breakdown may have mutated goals directly via goalsDao.
              // Bump refreshKey so ItemDetail re-fetches on return (Fix #1).
              setRefreshKey((k) => k + 1);
              back();
            }}
          />
        );
      case 'item-history':
        return <ItemHistory itemId={route.itemId} itemName={route.itemName} onBack={back} />;
    }
  }

  return (
    <>
      {stack.map((route, i) => (
        <View
          key={i}
          style={i === stack.length - 1 ? styles.screenVisible : styles.screenHidden}
          pointerEvents={i === stack.length - 1 ? 'auto' : 'none'}
        >
          {renderRoute(route)}
        </View>
      ))}
      <PickerSheet
        visible={pickerVisible}
        onPick={handlePickerPick}
        onRegisterTag={handlePickerRegisterTag}
        onClose={() => setPickerVisible(false)}
      />
      <DrawerSheet visible={drawerOpen} onClose={closeDrawer}>
        <IdentitySlot />
        <ScrollView style={drawerStyles.body}>
          <MyDashboardsSection
            active={drawerHomeActive}
            onPickHome={handleDrawerPickHome}
          />
          <ModulesSection
            activeId={drawerActiveModule}
            onPick={handleDrawerPickModule}
          />
        </ScrollView>
        <FooterGearRow onSettings={handleDrawerOpenSettings} />
      </DrawerSheet>
      <PerLogFieldsSheet
        visible={logFieldsPrompt !== null}
        itemName={logFieldsPrompt?.itemName ?? ''}
        fields={logFieldsPrompt?.fields ?? []}
        onCancel={() => {
          logFieldsPrompt?.resolve(null);
          setLogFieldsPrompt(null);
        }}
        onSubmit={(rows) => {
          logFieldsPrompt?.resolve(rows);
          setLogFieldsPrompt(null);
        }}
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
  screenVisible: {
    flex: 1,
  },
  screenHidden: {
    ...StyleSheet.absoluteFillObject,
    display: 'none',
  },
});

const drawerStyles = StyleSheet.create({
  body: { flex: 1 },
});
