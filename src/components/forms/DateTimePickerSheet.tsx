// src/components/forms/DateTimePickerSheet.tsx
// Wrapper around @react-native-community/datetimepicker. Android shows the
// native modal in a 2-step flow (date then time) when mode='date' / 'time'.
// For mode='datetime' we open them sequentially to keep the native chrome.

import { useState } from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';

interface Props {
  visible: boolean;
  initial?: Date;
  mode?: 'datetime' | 'date' | 'time';
  onConfirm: (iso: string) => void;
  onCancel: () => void;
}

export function DateTimePickerSheet({ visible, initial, mode = 'datetime', onConfirm, onCancel }: Props) {
  const [stage, setStage] = useState<'date' | 'time'>(mode === 'time' ? 'time' : 'date');
  const [pickedDate, setPickedDate] = useState<Date>(initial ?? new Date());

  if (!visible) return null;

  if (mode === 'date') {
    return (
      <DateTimePicker
        value={pickedDate}
        mode="date"
        onChange={(event, selected) => {
          if (event.type === 'dismissed' || !selected) {
            onCancel();
            return;
          }
          onConfirm(selected.toISOString());
        }}
      />
    );
  }

  if (mode === 'time') {
    return (
      <DateTimePicker
        value={pickedDate}
        mode="time"
        onChange={(event, selected) => {
          if (event.type === 'dismissed' || !selected) {
            onCancel();
            return;
          }
          onConfirm(selected.toISOString());
        }}
      />
    );
  }

  // datetime: date stage → time stage
  if (stage === 'date') {
    return (
      <DateTimePicker
        value={pickedDate}
        mode="date"
        onChange={(event, selected) => {
          if (event.type === 'dismissed' || !selected) {
            onCancel();
            return;
          }
          setPickedDate(selected);
          setStage('time');
        }}
      />
    );
  }

  return (
    <DateTimePicker
      value={pickedDate}
      mode="time"
      onChange={(event, selected) => {
        if (event.type === 'dismissed' || !selected) {
          onCancel();
          return;
        }
        // Combine pickedDate (date portion) + selected (time portion).
        const combined = new Date(pickedDate);
        combined.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
        onConfirm(combined.toISOString());
        setStage('date'); // reset for next open
      }}
    />
  );
}
