import pg from 'pg';

const { Pool } = pg;

type Row = Record<string, unknown>;

interface QueryResult<T = Row[] | Row | null> {
  data: T;
  error: { code?: string; message: string } | null;
}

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

const JSONB_COLUMNS = new Set(['items_summary']);
const SAFE_IDENT_RE = /^[a-z_][a-z0-9_]*$/;

const SCHEMA_SQL = `
create table if not exists stand_config (
  id text primary key,
  stand_name text not null,
  campus_location text not null,
  is_open boolean not null default true,
  prep_time_minutes integer not null default 15,
  bank_name text not null,
  account_number text not null,
  account_name text not null,
  use_external_booking_link boolean not null default false,
  external_booking_url text not null default '',
  owner_uid text not null default 'vendor',
  updated_at timestamptz not null default now()
);

create table if not exists orders (
  order_code text primary key,
  stand_owner_uid text not null default 'vendor',
  fulfillment_type text not null check (fulfillment_type in ('pickup', 'delivery')),
  campus_spot text not null,
  pickup_window text not null,
  items_summary jsonb not null default '[]'::jsonb,
  total_amount_naira numeric not null check (total_amount_naira >= 100 and total_amount_naira <= 500000),
  status text not null default 'pending_transfer' check (status in ('pending_transfer', 'confirmed', 'cooking', 'ready', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_orders_created_at on orders (created_at desc);

create table if not exists order_contacts (
  order_code text primary key references orders(order_code) on delete cascade,
  stand_owner_uid text not null default 'vendor',
  customer_name text not null,
  customer_phone text not null,
  transfer_sender_name text not null,
  transfer_note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists order_status (
  order_code text primary key references orders(order_code) on delete cascade,
  stand_owner_uid text not null default 'vendor',
  status text not null check (status in ('pending_transfer', 'confirmed', 'cooking', 'ready', 'completed', 'cancelled')),
  total_amount_naira numeric not null,
  item_count integer not null,
  fulfillment_type text not null check (fulfillment_type in ('pickup', 'delivery')),
  pickup_window text not null,
  updated_at timestamptz not null default now()
);

create table if not exists specials (
  id text primary key,
  title text not null,
  description text not null,
  tag text not null,
  price_naira numeric not null check (price_naira >= 50 and price_naira <= 50000),
  is_active boolean not null default true,
  owner_uid text not null default 'vendor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists daily_specials (
  id text primary key,
  day_of_week integer not null check (day_of_week >= 0 and day_of_week <= 6),
  day_label text not null,
  title text not null,
  subtitle text not null default '',
  description text not null,
  badge text not null,
  price_naira numeric not null check (price_naira >= 50 and price_naira <= 200000),
  original_price_naira numeric not null default 0,
  image_url text not null default '',
  is_active boolean not null default true,
  owner_uid text not null default 'vendor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vendor_menus (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  owner_uid text not null default 'vendor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vendor_menu_items (
  id text primary key,
  menu_id text not null references vendor_menus(id) on delete cascade,
  name text not null,
  description text not null default '',
  portion_label text not null default '',
  price_naira numeric not null check (price_naira >= 50 and price_naira <= 200000),
  is_active boolean not null default true,
  owner_uid text not null default 'vendor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists referrals (
  referral_code text primary key,
  stand_owner_uid text not null default 'vendor',
  completed_referrals_count integer not null default 0,
  bonus_points integer not null default 0,
  last_completed_order_code text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists referral_claims (
  order_code text primary key references orders(order_code) on delete cascade,
  referral_code text not null,
  stand_owner_uid text not null default 'vendor',
  bonus_points integer not null default 50,
  status text not null default 'pending' check (status in ('pending', 'awarded', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists group_orders (
  group_id text primary key,
  stand_owner_uid text not null default 'vendor',
  host_name text not null,
  status text not null default 'open' check (status in ('open', 'checked_out')),
  checkout_order_code text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists group_order_items (
  id text primary key,
  group_id text not null references group_orders(group_id) on delete cascade,
  title text not null,
  summary text not null,
  unit_price_naira numeric not null check (unit_price_naira >= 100 and unit_price_naira <= 200000),
  quantity integer not null check (quantity >= 1 and quantity <= 20),
  kind text not null check (kind in ('combo', 'custom')),
  added_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_ratings (
  order_code text primary key references orders(order_code) on delete cascade,
  stand_owner_uid text not null default 'vendor',
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null default '',
  items_summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists site_visits (
  session_id text primary key,
  stand_owner_uid text not null default 'vendor',
  date_key text not null,
  has_ordered boolean not null default false,
  order_code text not null default '',
  entry_route text not null default 'landing',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
`;

let pool: pg.Pool | null = null;
let schemaReadyPromise: Promise<void> | null = null;

function assertSafeIdent(ident: string): string {
  if (!SAFE_IDENT_RE.test(ident)) {
    throw new Error(`Invalid SQL identifier: ${ident}`);
  }
  return `"${ident}"`;
}

function getDatabaseUrl(): string {
  return (process.env.DATABASE_URL || '').trim();
}

export function isPgConfigured(): boolean {
  return getDatabaseUrl().length > 0;
}

function getPool(): pg.Pool | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  if (pool) return pool;

  const isLocalOrInternal =
    url.includes('localhost') ||
    url.includes('127.0.0.1') ||
    url.includes('.railway.internal');

  pool = new Pool({
    connectionString: url,
    ssl: isLocalOrInternal ? false : { rejectUnauthorized: false },
    max: 10,
  });
  return pool;
}

export async function initPgSchema(): Promise<boolean> {
  const p = getPool();
  if (!p) return false;
  if (!schemaReadyPromise) {
    schemaReadyPromise = p
      .query(SCHEMA_SQL)
      .then(() => undefined)
      .catch((err) => {
        schemaReadyPromise = null;
        throw err;
      });
  }
  await schemaReadyPromise;
  return true;
}

function serializeValue(col: string, val: unknown): unknown {
  if (JSONB_COLUMNS.has(col)) {
    return JSON.stringify(val ?? []);
  }
  return val;
}

class PgQueryBuilder implements PromiseLike<QueryResult<any>> {
  private table: string;
  private action: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private filters: Array<[string, unknown]> = [];
  private payload: Row | Row[] | null = null;
  private orderBy: { col: string; ascending: boolean } | null = null;
  private limitCount: number | null = null;
  private conflictCol: string | null = null;
  private ignoreDuplicates = false;
  private wantsReturn = false;
  private returnMode: 'list' | 'single' | 'maybeSingle' = 'list';

  constructor(table: string) {
    if (!Object.prototype.hasOwnProperty.call(PRIMARY_KEYS, table)) {
      throw new Error(`Unknown table: ${table}`);
    }
    this.table = table;
  }

  select(_cols?: string): this {
    if (this.action !== 'select') {
      this.wantsReturn = true;
    }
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
    assertSafeIdent(col);
    this.filters.push([col, val]);
    return this;
  }

  order(col: string, options?: { ascending?: boolean }): this {
    assertSafeIdent(col);
    this.orderBy = { col, ascending: options?.ascending !== false };
    return this;
  }

  limit(n: number): this {
    this.limitCount = Math.max(0, Math.floor(n));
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

  private async execute(): Promise<QueryResult<any>> {
    const p = getPool();
    if (!p) {
      return { data: null, error: { message: 'DATABASE_URL is not configured.' } };
    }
    await initPgSchema();

    const tbl = assertSafeIdent(this.table);
    const params: unknown[] = [];

    const addParam = (col: string, val: unknown): string => {
      params.push(serializeValue(col, val));
      const placeholder = `$${params.length}`;
      return JSONB_COLUMNS.has(col) ? `${placeholder}::jsonb` : placeholder;
    };

    const buildWhere = (): string => {
      if (this.filters.length === 0) return '';
      const clauses = this.filters.map(([col, val]) => `${assertSafeIdent(col)} = ${addParam(col, val)}`);
      return ` where ${clauses.join(' and ')}`;
    };

    const formatRows = (rows: Row[]): QueryResult<any> => {
      if (this.returnMode === 'maybeSingle') {
        return { data: rows[0] || null, error: null };
      }
      if (this.returnMode === 'single') {
        if (!rows[0]) return { data: null, error: { code: 'PGRST116', message: 'Row not found' } };
        return { data: rows[0], error: null };
      }
      return { data: rows, error: null };
    };

    try {
      if (this.action === 'select') {
        let sql = `select * from ${tbl}${buildWhere()}`;
        if (this.orderBy) {
          sql += ` order by ${assertSafeIdent(this.orderBy.col)} ${this.orderBy.ascending ? 'asc' : 'desc'}`;
        }
        if (typeof this.limitCount === 'number') {
          sql += ` limit ${this.limitCount}`;
        }
        const res = await p.query(sql, params);
        return formatRows(res.rows as Row[]);
      }

      if (this.action === 'insert' || this.action === 'upsert') {
        const items = Array.isArray(this.payload)
          ? this.payload
          : this.payload
            ? [this.payload]
            : [];
        if (items.length === 0) return formatRows([]);

        const cols = Object.keys(items[0]);
        cols.forEach((c) => assertSafeIdent(c));
        const colList = cols.map((c) => assertSafeIdent(c)).join(', ');
        const valueGroups = items.map(
          (item) => `(${cols.map((c) => addParam(c, item[c])).join(', ')})`
        );

        let sql = `insert into ${tbl} (${colList}) values ${valueGroups.join(', ')}`;
        if (this.action === 'upsert') {
          const conflict = this.conflictCol || PRIMARY_KEYS[this.table];
          const conflictIdent = assertSafeIdent(conflict);
          if (this.ignoreDuplicates) {
            sql += ` on conflict (${conflictIdent}) do nothing`;
          } else {
            const updates = cols
              .filter((c) => c !== conflict && c !== 'created_at')
              .map((c) => `${assertSafeIdent(c)} = excluded.${assertSafeIdent(c)}`);
            sql += updates.length > 0
              ? ` on conflict (${conflictIdent}) do update set ${updates.join(', ')}`
              : ` on conflict (${conflictIdent}) do nothing`;
          }
        }
        if (this.wantsReturn || this.returnMode !== 'list') {
          sql += ' returning *';
        }
        const res = await p.query(sql, params);
        return formatRows(res.rows as Row[]);
      }

      if (this.action === 'update') {
        const patch = (this.payload && !Array.isArray(this.payload) ? this.payload : {}) as Row;
        const cols = Object.keys(patch);
        if (cols.length === 0) return formatRows([]);
        const sets = cols.map((c) => `${assertSafeIdent(c)} = ${addParam(c, patch[c])}`);
        let sql = `update ${tbl} set ${sets.join(', ')}${buildWhere()}`;
        if (this.wantsReturn || this.returnMode !== 'list') {
          sql += ' returning *';
        }
        const res = await p.query(sql, params);
        return formatRows(res.rows as Row[]);
      }

      // delete
      let sql = `delete from ${tbl}${buildWhere()}`;
      if (this.wantsReturn || this.returnMode !== 'list') {
        sql += ' returning *';
      }
      const res = await p.query(sql, params);
      return formatRows(res.rows as Row[]);
    } catch (err: unknown) {
      const pgErr = err as { code?: string; message?: string };
      return {
        data: null,
        error: { code: pgErr?.code, message: pgErr?.message || 'Database error' },
      };
    }
  }

  then<TResult1 = QueryResult<any>, TResult2 = never>(
    onfulfilled?: ((value: QueryResult<any>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

const pgDbClient = {
  from(table: string): PgQueryBuilder {
    return new PgQueryBuilder(table);
  },
};

export function getPgDb() {
  if (!isPgConfigured()) return null;
  return pgDbClient;
}
