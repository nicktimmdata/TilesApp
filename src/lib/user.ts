// Phase 1 is single-user on a single device. The user_id column is kept on
// every table for forward compat; until auth lands we stamp every row with this.
export const DEFAULT_USER_ID = 'local-user';
