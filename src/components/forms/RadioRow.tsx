// Single-select chip group. Thin wrapper around ChipRow + Chip that enforces
// "exactly one selected" semantics — the dec-0024 RadioRow primitive used by
// Xb (recurrence, time-of-day) and Xc (pd-intent radio).

import { ChipRow } from './ChipRow';
import { Chip } from './Chip';
import type { ColorKey } from '../../theme/tokens';

export interface RadioOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  options: ReadonlyArray<RadioOption<T>>;
  selected: T | null;
  onSelect: (value: T) => void;
  hue?: ColorKey;
}

export function RadioRow<T extends string>({
  options,
  selected,
  onSelect,
  hue,
}: Props<T>) {
  return (
    <ChipRow>
      {options.map((opt) => (
        <Chip
          key={opt.value}
          on={selected === opt.value}
          hue={hue}
          onPress={() => onSelect(opt.value)}
        >
          {opt.label}
        </Chip>
      ))}
    </ChipRow>
  );
}
