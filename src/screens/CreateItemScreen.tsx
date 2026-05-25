// Full-screen create + edit screen per dec-0026. One component, two modes.
// Phase 2 wraps the existing CreateItem / EditItem bodies; later phases swap
// the internal render to a fieldConfigFor-driven layout.

import { CreateItem } from './CreateItem';
import { EditItem } from './EditItem';
import { type EntryId } from '../components/picker/PickerEntries';
import type { ID, RuleObj, Slot } from '../types';

interface NewModeProps {
  mode: 'new';
  entryId: EntryId;
  initialName?: string;
  onCancel: () => void;
  onCreated: () => void;
  onCustomRecurrence?: (
    slots: Slot[],
    initial: RuleObj | undefined,
    onSave: (rules: RuleObj[]) => void
  ) => void;
}

interface EditModeProps {
  mode: 'edit';
  itemId: ID;
  onBack: () => void;
  onSaved: () => void;
  onOpenLogFields?: (itemId: ID, itemName: string) => void;
}

type Props = NewModeProps | EditModeProps;

export function CreateItemScreen(props: Props) {
  if (props.mode === 'new') {
    return (
      <CreateItem
        entryId={props.entryId}
        initialName={props.initialName}
        onCancel={props.onCancel}
        onCreated={props.onCreated}
        onCustomRecurrence={props.onCustomRecurrence}
      />
    );
  }
  return (
    <EditItem
      itemId={props.itemId}
      onBack={props.onBack}
      onSaved={props.onSaved}
      onOpenLogFields={props.onOpenLogFields}
    />
  );
}
