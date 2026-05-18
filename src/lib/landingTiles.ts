import type { ModuleId } from './moduleNav';

export interface LandingTile {
  id: ModuleId;
  seeLabel: string;
  padBody: boolean;
}

export const LANDING_TILES: readonly LandingTile[] = [
  { id: 'pinned',   seeLabel: 'See all', padBody: false },
  { id: 'today',    seeLabel: 'See all', padBody: true  },
  { id: 'calendar', seeLabel: 'Open',    padBody: true  },
  { id: 'inbox',    seeLabel: 'Triage',  padBody: true  },
  { id: 'notes',    seeLabel: 'See all', padBody: false },
  { id: 'lists',    seeLabel: 'See all', padBody: true  },
] as const;
