import { Kysely, PostgresDialect } from 'kysely';
import { Pool, PoolConfig } from 'pg';
import { Database } from './types';

declare module 'pg' {
  interface PoolError extends Error {
    code: string;
  }

  interface Pool {
    on(
      event: 'release' | 'error',
      listener: (err: PoolError, client: PoolClient) => void,
    ): this;
  }
}

export type K = Kysely<Database>;

const options: PoolConfig = {
  host: process.env.POSTGRES_HOST,
  port: Number(process.env.POSTGRES_PORT),
  database: String(process.env.POSTGRES_DB),
  user: String(process.env.POSTGRES_USER),
  password: String(process.env.POSTGRES_PASSWORD),
  ssl:
    process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test'
      ? undefined
      : {
          rejectUnauthorized: true,
        },
  max: 10,
  idleTimeoutMillis: 0,
  connectionTimeoutMillis: 30_000,
};

const pool = new Pool(options);

pool.on('error', (err) => {
  // Ignore `error: terminating connection due to administrator command` on test
  if (err.code === '57P01' && process.env.NODE_ENV === 'test') return;

  console.error('Pool error:', err);
});

export const db = new Kysely<Database>({
  dialect: new PostgresDialect({ pool }),
});
