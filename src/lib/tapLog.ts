// Shared tap-to-log path. All trigger sources (manual row tap, NFC scan,
// widget, future webhooks) funnel here so the dispatch logic + write contract
// stay in one place. CONTEXT.md §2 "every future trigger source funnels into
// one function." Replaces the S6.6 foundation-phase stubs in Dashboard.tsx,
// ListDetail.tsx, and lib/nfc.ts.

import type {
  ActionLog,
  ID,
  Item,
  JSONObject,
  RecordActionFieldInput,
  SourceName,
  TapDispatchResult,
  TapGesture,
} from '../types';
import { dispatchTap } from '../db/tapDispatcher';
import { recordAction } from '../db/writePath';
import { getLatestActionByItemIds } from '../db/actionLogsDao';

export interface LogTapInput {
  item: Item;
  gesture: TapGesture;
  source?: SourceName;
  // ISO 8601 timestamp; defaults to now(). Tests inject for determinism.
  tap_timestamp?: string;
  // Pre-write prompt hook per dec-0024 key_lock #7. When the dispatched
  // behavior is per-log-fields AND the target item's tracked_properties is
  // non-empty, this callback is awaited BEFORE recordAction. Returning an
  // array appends those fields to the single recordAction call (same
  // occurrence_id). Returning null cancels the tap (no rows written).
  // When omitted on a per-log-fields tap, falls through with no prompt —
  // log lands with just pd-tap + pd-actioned_at, matching pre-Xc behavior.
  promptForFields?: (
    item: Item,
    trackedPropertyIds: string[]
  ) => Promise<RecordActionFieldInput[] | null>;
}

export type LogTapResult =
  | {
      ok: true;
      target_item_id: ID;
      occurrence_id: ID;
      log_ids: ID[];
      latest_log: ActionLog | null;
      dispatch: TapDispatchResult;
    }
  | {
      ok: false;
      reason: NonNullable<TapDispatchResult['reject_reason']> | 'cancelled';
      dispatch: TapDispatchResult;
    };

export async function logTap(input: LogTapInput): Promise<LogTapResult> {
  const tap_timestamp = input.tap_timestamp ?? new Date().toISOString();
  const dispatch = await dispatchTap({
    item_id: input.item.id,
    tap_timestamp,
    gesture: input.gesture,
    source: input.source,
    user_id: input.item.user_id,
  });

  if (dispatch.reject_reason || !dispatch.target_item_id) {
    return {
      ok: false,
      reason: dispatch.reject_reason ?? 'no_behavior_handler',
      dispatch,
    };
  }

  // Pre-write prompt hook (dec-0024 key_lock #7). Per-log-fields-only; only
  // when the item declares tracked_properties. Cancellation returns ok:false
  // with reason='cancelled' and writes nothing.
  let mergedFields: RecordActionFieldInput[] = dispatch.fields;
  if (dispatch.behavior === 'per-log-fields' && input.promptForFields) {
    const trackedRaw =
      (input.item.behavior_config?.['per-log-fields'] as JSONObject | undefined)
        ?.tracked_properties;
    const tracked = Array.isArray(trackedRaw)
      ? (trackedRaw as unknown[]).filter((s): s is string => typeof s === 'string')
      : [];
    if (tracked.length > 0) {
      const promptResult = await input.promptForFields(input.item, tracked);
      if (promptResult === null) {
        return { ok: false, reason: 'cancelled', dispatch };
      }
      mergedFields = [...dispatch.fields, ...promptResult];
    }
  }

  const source: SourceName =
    input.source ??
    (input.gesture === 'nfc' ? 'nfc' : input.gesture === 'widget' ? 'widget' : 'manual');

  const write = await recordAction({
    item_id: dispatch.target_item_id,
    user_id: input.item.user_id,
    source,
    behavior: dispatch.behavior ?? null,
    actioned_at: tap_timestamp,
    fields: mergedFields,
    lifecycle_payload: dispatch.lifecycle_payload,
  });

  const latestMap = await getLatestActionByItemIds([dispatch.target_item_id]);
  return {
    ok: true,
    target_item_id: dispatch.target_item_id,
    occurrence_id: write.occurrence_id,
    log_ids: write.log_ids,
    latest_log: latestMap.get(dispatch.target_item_id) ?? null,
    dispatch,
  };
}
