// Shared tap-to-log path. All trigger sources (manual row tap, NFC scan,
// widget, future webhooks) funnel here so the dispatch logic + write contract
// stay in one place. CONTEXT.md §2 "every future trigger source funnels into
// one function." Replaces the S6.6 foundation-phase stubs in Dashboard.tsx,
// ListDetail.tsx, and lib/nfc.ts.

import type {
  ActionLog,
  ID,
  Item,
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
      reason: NonNullable<TapDispatchResult['reject_reason']>;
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

  const source: SourceName =
    input.source ??
    (input.gesture === 'nfc' ? 'nfc' : input.gesture === 'widget' ? 'widget' : 'manual');

  const write = await recordAction({
    item_id: dispatch.target_item_id,
    user_id: input.item.user_id,
    source,
    behavior: dispatch.behavior ?? null,
    actioned_at: tap_timestamp,
    fields: dispatch.fields,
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
