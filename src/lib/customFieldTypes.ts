// Custom field type catalog (Xc per dec-0025 Amendment 2026-05-19).
// 5 types ship in Xc: scale / number / text / multi-tag / yes-no.
// Date deferred. Single-tag merged into multi-tag.
//
// Each custom field is stored as a `property_defs` row. The user-facing type
// (CustomFieldType) maps to a PropertyDefType for storage column selection,
// with the full CustomFieldConfig persisted on `validation`.

import type {
  CustomFieldConfig,
  CustomFieldType,
  JSONObject,
  JSONValue,
  LogFieldDef,
  PropertyDef,
  PropertyDefType,
} from '../types';

export const CUSTOM_FIELD_TYPE_TO_PD_TYPE: Record<CustomFieldType, PropertyDefType> = {
  scale:    'number',
  number:   'number',
  text:     'text',
  multitag: 'json_array',
  yesno:    'number',
};

export interface FieldValueRow {
  value_text?: string;
  value_num?: number;
  value_date?: string;
  value_json?: JSONValue;
}

// UI value → typed value_* row. Caller passes the resolved CustomFieldConfig
// from a LogFieldDef plus the user's submitted value; we return the row shape
// writePath.recordAction will mint into action_logs / item_properties.
export function customFieldValueToRow(
  config: CustomFieldConfig,
  value: unknown
): FieldValueRow {
  switch (config.type) {
    case 'scale': {
      const n = clampNum(Number(value), config.min, config.max);
      return { value_num: n };
    }
    case 'number': {
      return { value_num: Number(value) };
    }
    case 'text': {
      return { value_text: String(value ?? '') };
    }
    case 'multitag': {
      const arr = Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
      return { value_json: arr };
    }
    case 'yesno': {
      return { value_num: value ? 1 : 0 };
    }
  }
}

function clampNum(n: number, min: number, max: number): number {
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

// PropertyDef (loaded from DB) → derived LogFieldDef.
// validation JSON shape per custom-field type:
//   scale    → { fieldType: 'scale', min, max }
//   number   → { fieldType: 'number', unit?, precision? }
//   text     → { fieldType: 'text', multiline? }   (optional; pd-notes etc. infer)
//   multitag → { fieldType: 'multitag', options: string[] }
//   yesno    → { fieldType: 'yesno' }
//
// System pds without a fieldType marker default per pd.type:
//   text → CustomFieldType 'text'
//   number → 'number' (unless allowed_values present — then ignored for log-field UI)
//   json_array → 'multitag' (with empty options)
export function logFieldDefFrom(pd: PropertyDef): LogFieldDef {
  const validation = (pd.validation ?? {}) as JSONObject;
  const declaredType = validation.fieldType as CustomFieldType | undefined;
  const fieldType = declaredType ?? inferFromPdType(pd.type);
  const config = buildConfig(fieldType, validation);
  const required = (validation.required as boolean | undefined) ?? false;
  const source: LogFieldDef['source'] = pd.is_system
    ? 'system'
    : pd.locked_to_parent
      ? 'scoped'
      : 'shared';
  return {
    property_def_id: pd.id,
    name: pd.name,
    fieldType,
    config,
    required,
    source,
  };
}

function inferFromPdType(t: PropertyDefType): CustomFieldType {
  switch (t) {
    case 'text': return 'text';
    case 'number': return 'number';
    case 'json_array': return 'multitag';
    case 'date': return 'text';
  }
}

function buildConfig(t: CustomFieldType, v: JSONObject): CustomFieldConfig {
  switch (t) {
    case 'scale':
      return {
        type: 'scale',
        min: typeof v.min === 'number' ? v.min : 1,
        max: typeof v.max === 'number' ? v.max : 5,
      };
    case 'number':
      return {
        type: 'number',
        unit: typeof v.unit === 'string' ? v.unit : undefined,
        precision: typeof v.precision === 'number' ? v.precision : undefined,
      };
    case 'text':
      return {
        type: 'text',
        multiline: v.multiline === true ? true : undefined,
      };
    case 'multitag':
      return {
        type: 'multitag',
        options: Array.isArray(v.options) ? (v.options as string[]) : [],
      };
    case 'yesno':
      return { type: 'yesno' };
  }
}
