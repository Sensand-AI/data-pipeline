import { Kysely, PostgresDialect } from 'kysely';
import { Pool, PoolConfig } from 'pg';
import { LandManagementDatabase } from './types';
import { getLandManagementDbConnection } from '../land-management-db-secret';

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

export type landManagementK = Kysely<LandManagementDatabase>;

export const db = new Kysely<LandManagementDatabase>({
  dialect: new PostgresDialect({
    pool: async function () {
      const connection = await getLandManagementDbConnection();
      const options: PoolConfig = {
        host: connection.LM_POSTGRES_HOST,
        port: Number(connection.LM_POSTGRES_PORT),
        database: connection.LM_POSTGRES_DB,
        user: connection.LM_POSTGRES_USER,
        password: connection.LM_POSTGRES_PASSWORD,
        ssl:
          process.env.ENVIRONMENT === 'development'
            ? undefined
            : {
                rejectUnauthorized: true,
              },
        max: 10,
        idleTimeoutMillis: 0,
        connectionTimeoutMillis: 40_000,
      };

      const pool = new Pool(options);

      pool.on('error', (err) => {
        // Ignore `error: terminating connection due to administrator command` on test
        if (err.code === '57P01' && process.env.NODE_ENV === 'test') return;

        console.error('Pool error:', err);
      });

      return pool;
    },
  }),
});
