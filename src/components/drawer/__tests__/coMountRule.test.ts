import { applyDrawerOpen } from '../coMountRule';

describe('applyDrawerOpen', () => {
  test('dismisses visible picker and opens drawer', () => {
    expect(applyDrawerOpen({ pickerVisible: true, drawerOpen: false })).toEqual({
      pickerVisible: false,
      drawerOpen: true,
    });
  });

  test('idempotent when drawer already open + picker already closed', () => {
    expect(applyDrawerOpen({ pickerVisible: false, drawerOpen: true })).toEqual({
      pickerVisible: false,
      drawerOpen: true,
    });
  });

  test('opens drawer from clean state without surfacing picker', () => {
    expect(applyDrawerOpen({ pickerVisible: false, drawerOpen: false })).toEqual({
      pickerVisible: false,
      drawerOpen: true,
    });
  });
});
