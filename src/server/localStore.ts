import fs from 'fs';
import path from 'path';

type Row = Record<string, unknown>;
type DbState = Record<string, Row[]>;

const PRIMARY_KEYS: Record<string, string> = {
  stand_config: 'id',
  orders: 'order_code',
  order_contacts: 'order_code',
  order_status: 'order_code',
  specials: 'id',
  daily_specials: 'id',
  vendor_menus: 'id',
  vendor_menu_items: 'id',
  referrals: 'referral_code',
  referral_claims: 'order_code',
  group_orders: 'group_id',
  group_order_items: 'id',
  order_ratings: 'order_code',
  site_visits: 'session_id',
};

const ALL_TABLES = Object.keys(PRIMARY_KEYS);

interface QueryResult<T = Row[] | Row | null> {
  data: T;
  error: { code?: string; message: string } | null;
}

function getStorePath(): string {
  const baseDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(process.cwd(), '.data');
  return path.join(baseDir, 'kitchen-db.json');
}

function createEmptyState(): DbState {
  const state: DbState = {};
  for (const t of ALL_TABLES) state[t] = [];
  return state;
}

let cachedState: DbState | null = null;
let cachedPath = '';

function loadState(): DbState {
  const filePath = getStorePath();
  if (cachedState && cachedPath === filePath) return cachedState;

  cachedPath = filePath;
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw) as DbState;
      const state = createEmptyState();
      for (const t of ALL_TABLES) {
        if (Array.isArray(parsed?.[t])) state[t] = parsed[t];
      }
      cachedState = state;
      return state;
    }
  } catch (err) {
    console.warn('[localStore] Failed to load existing store, starting clean:', err);
  }
  cachedState = createEmptyState();
  return cachedState;
}

function persistState(state: DbState): void {
  const filePath = getStorePath();
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function matchesFilters(row: Row, filters: Array<[string, unknown]>): boolean {
  for (const [col, val] of filters) {
    if (row[col] !== val) return false;
  }
  return true;
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b));
}

function cloneRow(row: Row): Row {
  return JSON.parse(JSON.stringify(row)) as Row;
}

class LocalQueryBuilder implements PromiseLike<QueryResult<any>> {
  private table: string;
  private action: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private filters: Array<[string, unknown]> = [];
  private payload: Row | Row[] | null = null;
  private orderBy: { col: string; ascending: boolean } | null = null;
  private limitCount: number | null = null;
  private conflictCol: string | null = null;
  private ignoreDuplicates = false;
  private returnMode: 'list' | 'single' | 'maybeSingle' = 'list';

  constructor(table: string) {
    this.table = table;
  }

  select(_cols?: string): this {
    return this;
  }

  insert(payload: Row | Row[]): this {
    this.action = 'insert';
    this.payload = payload;
    return this;
  }

  update(patch: Row): this {
    this.action = 'update';
    this.payload = patch;
    return this;
  }

  upsert(
    payload: Row | Row[],
    options?: { onConflict?: string; ignoreDuplicates?: boolean }
  ): this {
    this.action = 'upsert';
    this.payload = payload;
    this.conflictCol = options?.onConflict || null;
    this.ignoreDuplicates = Boolean(options?.ignoreDuplicates);
    return this;
  }

  delete(): this {
    this.action = 'delete';
    return this;
  }

  eq(col: string, val: unknown): this {
    this.filters.push([col, val]);
    return this;
  }

  order(col: string, options?: { ascending?: boolean }): this {
    this.orderBy = { col, ascending: options?.ascending !== false };
    return this;
  }

  limit(n: number): this {
    this.limitCount = n;
    return this;
  }

  maybeSingle(): this {
    this.returnMode = 'maybeSingle';
    return this;
  }

  single(): this {
    this.returnMode = 'single';
    return this;
  }

  private execute(): QueryResult<any> {
    const state = loadState();
    const pk = PRIMARY_KEYS[this.table] || 'id';
    if (!state[this.table]) state[this.table] = [];
    const rows = state[this.table];

    if (this.action === 'select') {
      let matched = rows.filter((r) => matchesFilters(r, this.filters)).map(cloneRow);
      if (this.orderBy) {
        const { col, ascending } = this.orderBy;
        matched.sort((a, b) => (ascending ? compareValues(a[col], b[col]) : compareValues(b[col], a[col])));
      }
      if (typeof this.limitCount === 'number' && this.limitCount >= 0) {
        matched = matched.slice(0, this.limitCount);
      }
      if (this.returnMode === 'maybeSingle') {
        return { data: matched[0] || null, error: null };
      }
      if (this.returnMode === 'single') {
        if (!matched[0]) return { data: null, error: { code: 'PGRST116', message: 'Row not found' } };
        return { data: matched[0], error: null };
      }
      return { data: matched, error: null };
    }

    if (this.action === 'insert') {
      const items = Array.isArray(this.payload) ? this.payload : this.payload ? [this.payload] : [];
      const inserted: Row[] = [];
      for (const item of items) {
        const keyVal = item[pk];
        if (keyVal !== undefined && rows.some((r) => r[pk] === keyVal)) {
          return { data: null, error: { code: '23505', message: 'Duplicate key violation' } };
        }
        const copy = cloneRow(item);
        rows.push(copy);
        inserted.push(cloneRow(copy));
      }
      persistState(state);
      if (this.returnMode === 'single') return { data: inserted[0] || null, error: null };
      if (this.returnMode === 'maybeSingle') return { data: inserted[0] || null, error: null };
      return { data: inserted, error: null };
    }

    if (this.action === 'upsert') {
      const items = Array.isArray(this.payload) ? this.payload : this.payload ? [this.payload] : [];
      const conflictKey = this.conflictCol || pk;
      const result: Row[] = [];
      for (const item of items) {
        const keyVal = item[conflictKey];
        const idx = keyVal !== undefined ? rows.findIndex((r) => r[conflictKey] === keyVal) : -1;
        if (idx >= 0) {
          if (this.ignoreDuplicates) {
            result.push(cloneRow(rows[idx]));
          } else {
            rows[idx] = { ...rows[idx], ...cloneRow(item) };
            result.push(cloneRow(rows[idx]));
          }
        } else {
          const copy = cloneRow(item);
          if (copy.created_at === undefined && copy.updated_at !== undefined) {
            copy.created_at = copy.updated_at;
          }
          rows.push(copy);
          result.push(cloneRow(copy));
        }
      }
      persistState(state);
      if (this.returnMode === 'single') return { data: result[0] || null, error: null };
      if (this.returnMode === 'maybeSingle') return { data: result[0] || null, error: null };
      return { data: result, error: null };
    }

    if (this.action === 'update') {
      const patch = (this.payload && !Array.isArray(this.payload) ? this.payload : {}) as Row;
      const updated: Row[] = [];
      for (let i = 0; i < rows.length; i += 1) {
        if (matchesFilters(rows[i], this.filters)) {
          rows[i] = { ...rows[i], ...cloneRow(patch) };
          updated.push(cloneRow(rows[i]));
        }
      }
      persistState(state);
      if (this.returnMode === 'single') {
        if (!updated[0]) return { data: null, error: { code: 'PGRST116', message: 'Row not found' } };
        return { data: updated[0], error: null };
      }
      if (this.returnMode === 'maybeSingle') return { data: updated[0] || null, error: null };
      return { data: updated, error: null };
    }

    // delete
    const deleted: Row[] = [];
    const remaining: Row[] = [];
    for (const r of rows) {
      if (matchesFilters(r, this.filters)) {
        deleted.push(r);
      } else {
        remaining.push(r);
      }
    }
    state[this.table] = remaining;

    // Cascade delete menu items when a vendor menu is removed
    if (this.table === 'vendor_menus' && deleted.length > 0) {
      const removedIds = new Set(deleted.map((m) => String(m.id)));
      state.vendor_menu_items = (state.vendor_menu_items || []).filter(
        (item) => !removedIds.has(String(item.menu_id))
      );
    }

    persistState(state);
    return { data: deleted.map(cloneRow), error: null };
  }

  then<TResult1 = QueryResult<any>, TResult2 = never>(
    onfulfilled?: ((value: QueryResult<any>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    try {
      return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
    } catch (err) {
      return Promise.reject(err).then(onfulfilled, onrejected);
    }
  }
}

const localDbClient = {
  from(table: string): LocalQueryBuilder {
    return new LocalQueryBuilder(table);
  },
};

export function getLocalDb() {
  return localDbClient;
}
