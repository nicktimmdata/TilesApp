// Custom Expo config plugin: add the NFC TAG_DISCOVERED intent filter to
// MainActivity so Android dispatches tag-tap events to us when the app is
// closed (cold-start path).
//
// Why a custom plugin instead of app.json's `android.intentFilters`:
// Expo's intentFilters shorthand prepends "android.intent.action." to every
// action name, even when the action is in a different namespace. Our action
// is "android.nfc.action.TAG_DISCOVERED" — passing it via intentFilters
// produced a registered action of "android.intent.action.android.nfc.action
// .TAG_DISCOVERED" (verified via `adb shell dumpsys package`), which never
// matches a real NFC dispatch. Writing the manifest XML directly avoids
// that name-munging.
//
// Delete this plugin if Expo ever fixes the prepending behavior for
// non-android.intent.* actions.

const { withAndroidManifest } = require('@expo/config-plugins');

const NFC_ACTION = 'android.nfc.action.TAG_DISCOVERED';
const DEFAULT_CATEGORY = 'android.intent.category.DEFAULT';

module.exports = function withNfcIntentFilter(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (!application) return cfg;

    const mainActivity = application.activity?.find(
      (a) => a.$['android:name'] === '.MainActivity'
    );
    if (!mainActivity) return cfg;

    if (!mainActivity['intent-filter']) mainActivity['intent-filter'] = [];

    // Skip if a TAG_DISCOVERED filter already exists (idempotent — guards
    // against double-add on prebuild re-runs).
    const alreadyHasIt = mainActivity['intent-filter'].some((f) =>
      f.action?.some((a) => a.$?.['android:name'] === NFC_ACTION)
    );
    if (alreadyHasIt) return cfg;

    mainActivity['intent-filter'].push({
      action: [{ $: { 'android:name': NFC_ACTION } }],
      category: [{ $: { 'android:name': DEFAULT_CATEGORY } }],
    });

    return cfg;
  });
};
