import {
  customFieldValueToRow,
  logFieldDefFrom,
  CUSTOM_FIELD_TYPE_TO_PD_TYPE,
} from '../customFieldTypes';
import type { PropertyDef } from '../../types';

describe('customFieldValueToRow', () => {
  test('scale clamps to min/max + writes value_num', () => {
    expect(customFieldValueToRow({ type: 'scale', min: 1, max: 5 }, 3))
      .toEqual({ value_num: 3 });
    expect(customFieldValueToRow({ type: 'scale', min: 1, max: 5 }, 0))
      .toEqual({ value_num: 1 });
    expect(customFieldValueToRow({ type: 'scale', min: 1, max: 5 }, 10))
      .toEqual({ value_num: 5 });
  });

  test('number writes value_num as-is (no clamping)', () => {
    expect(customFieldValueToRow({ type: 'number' }, 42))
      .toEqual({ value_num: 42 });
    expect(customFieldValueToRow({ type: 'number', unit: 'psi' }, 32.5))
      .toEqual({ value_num: 32.5 });
  });

  test('text writes value_text', () => {
    expect(customFieldValueToRow({ type: 'text' }, 'felt good'))
      .toEqual({ value_text: 'felt good' });
  });

  test('multitag writes value_json (json_array)', () => {
    expect(customFieldValueToRow({ type: 'multitag', options: ['a','b','c'] }, ['a','c']))
      .toEqual({ value_json: ['a', 'c'] });
  });

  test('yesno writes value_num 0 or 1', () => {
    expect(customFieldValueToRow({ type: 'yesno' }, true)).toEqual({ value_num: 1 });
    expect(customFieldValueToRow({ type: 'yesno' }, false)).toEqual({ value_num: 0 });
  });
});

describe('logFieldDefFrom', () => {
  test('system text pd → text field, source=system', () => {
    const pd: PropertyDef = {
      id: 'pd-notes', name: 'notes', type: 'text',
      validation: null, allowed_values: null,
      allowed_kinds: ['regular','occurrence'],
      defaulted_active_kinds: ['regular','occurrence'],
      is_system: true, parent_item_id: null, locked_to_parent: false,
      created_at: '2026-05-20T00:00:00Z',
    };
    const field = logFieldDefFrom(pd);
    expect(field.property_def_id).toBe('pd-notes');
    expect(field.name).toBe('notes');
    expect(field.fieldType).toBe('text');
    expect(field.config).toEqual({ type: 'text' });
    expect(field.source).toBe('system');
  });

  test('scoped scale pd (validation {min,max,fieldType:scale}) → scale field, source=scoped', () => {
    const pd: PropertyDef = {
      id: 'pd-mood', name: 'mood', type: 'number',
      validation: { min: 1, max: 5, fieldType: 'scale' },
      allowed_values: null,
      allowed_kinds: ['regular'],
      defaulted_active_kinds: [],
      is_system: false, parent_item_id: 'it-1', locked_to_parent: true,
      created_at: '2026-05-20T00:00:00Z',
    };
    const field = logFieldDefFrom(pd);
    expect(field.fieldType).toBe('scale');
    expect(field.config).toEqual({ type: 'scale', min: 1, max: 5 });
    expect(field.source).toBe('scoped');
  });

  test('scoped multitag pd (validation {fieldType:multitag, options}) → multitag field', () => {
    const pd: PropertyDef = {
      id: 'pd-symptoms', name: 'symptoms', type: 'json_array',
      validation: { fieldType: 'multitag', options: ['headache','nausea','fatigue'] },
      allowed_values: null, allowed_kinds: ['regular'], defaulted_active_kinds: [],
      is_system: false, parent_item_id: 'it-1', locked_to_parent: true,
      created_at: '2026-05-20T00:00:00Z',
    };
    const field = logFieldDefFrom(pd);
    expect(field.fieldType).toBe('multitag');
    expect(field.config).toEqual({ type: 'multitag', options: ['headache','nausea','fatigue'] });
  });
});

describe('CUSTOM_FIELD_TYPE_TO_PD_TYPE', () => {
  test('maps each custom type to a PropertyDefType', () => {
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.scale).toBe('number');
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.number).toBe('number');
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.text).toBe('text');
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.multitag).toBe('json_array');
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.yesno).toBe('number');
  });
});
