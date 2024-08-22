import { Kysely, PostgresDialect } from 'kysely';
import { Pool, PoolConfig } from 'pg';
import { PipelineDatabase } from './types';
import { getPipelineDbConnection } from '../pipeline-db-secret';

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

export type pipelineK = Kysely<PipelineDatabase>;

export const db = new Kysely<PipelineDatabase>({
  dialect: new PostgresDialect({
    pool: async function () {
      const connection = await getPipelineDbConnection();
      const options: PoolConfig = {
        host: connection.POSTGRES_HOST,
        port: Number(connection.POSTGRES_PORT),
        database: connection.POSTGRES_DB,
        user: connection.POSTGRES_USER,
        password: connection.POSTGRES_PASSWORD,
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
