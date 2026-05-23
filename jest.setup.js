// Pin TZ for test determinism. Production runs in the user's local TZ; tests
// pin UTC so windowBounds / dates helpers produce identical bounds to the
// pre-local-aware era — existing assertions stay green. Local-aware behavior
// is validated on-device via phone-smoke, not in Jest.
//
// NOTE: Node caches the system TZ on first Date construction, which happens
// before setupFiles runs. Setting `process.env.TZ` here is therefore a no-op
// in most cases — the authoritative setter is `cross-env TZ=UTC` in the
// `test` npm script (package.json). This file stays as a defensive backstop
// for any runner path that doesn't go through the script.
process.env.TZ = 'UTC';
