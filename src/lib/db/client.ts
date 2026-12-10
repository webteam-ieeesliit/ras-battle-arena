/**
 * The only place the app opens database connections. SERVER CODE ONLY.
 *
 * Works with the local Docker Postgres and with Supabase's transaction pooler.
 * Always pass values as parameters ($1, $2 ...); never build SQL from strings.
 */
import { Pool, type PoolClient, type QueryResultRow } from "pg";

export type Query = <T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params?: unknown[]
) => Promise<T[]>;

// One pool per server process, kept across hot reloads in development.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. See .env.example");
  }
  return url;
}

function getPool(): Pool {
  if (!globalForDb.pgPool) {
    const connectionString = getDatabaseUrl();
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);
    const ca = process.env.DATABASE_CA_CERT;
    globalForDb.pgPool = new Pool({
      connectionString,
      // Encrypted everywhere but localhost; the certificate is verified when
      // DATABASE_CA_CERT is provided (download it from the Supabase dashboard).
      ssl: local ? false : ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return globalForDb.pgPool;
}

/** Run one statement and get its rows. */
export const query: Query = async <T extends QueryResultRow>(sql: string, params?: unknown[]) => {
  const result = await getPool().query<T>(sql, params);
  return result.rows;
};

/** Run several statements as one unit: all succeed, or none do. */
export async function transaction<T>(work: (q: Query) => Promise<T>): Promise<T> {
  const client: PoolClient = await getPool().connect();
  const q: Query = async <R extends QueryResultRow>(sql: string, params?: unknown[]) =>
    (await client.query<R>(sql, params)).rows;
  try {
    await client.query("begin");
    const value = await work(q);
    await client.query("commit");
    return value;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
