// Co-mount rule per docs/sessions/M1-S6.12-prep.md §5:
// "Opening the drawer dismisses any visible picker so only one transient
// surface is on screen at a time." Pure-logic helper kept testable without
// a component test (CLAUDE.md CR9 — UI behavior tests deferred).

export interface CoMountState {
  pickerVisible: boolean;
  drawerOpen: boolean;
}

export function applyDrawerOpen(prev: CoMountState): CoMountState {
  return { ...prev, pickerVisible: false, drawerOpen: true };
}
