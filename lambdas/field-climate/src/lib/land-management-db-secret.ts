import { ZodError, z } from 'zod';
import { Logger } from '@nestjs/common';
import { SecretsManager } from 'aws-sdk';

const zStringAsNumber = z.string().refine((val) => !isNaN(Number(val)));

const logger = new Logger('ENV');
const secretName = process.env.LM_DB_CREDENTIALS_SECRET_NAME;
const endpoint = process.env.LM_DB_PROXY_ENDPOINT;

const DB_CONNECTION_SCHEMA = z.object({
  POSTGRES_USER: z.string(),
  POSTGRES_PASSWORD: z.string(),
  POSTGRES_DB: z.string(),
  POSTGRES_PORT: zStringAsNumber,
  POSTGRES_HOST: z.string().min(1),
});

export async function getLandManagementDBSecrets(secretName: string) {
  const secretsManagerClient = new SecretsManager({});

  const secret = await secretsManagerClient
    .getSecretValue({
      SecretId: secretName,
    })
    .promise();

  const dbCreds = JSON.parse(secret.SecretString!) as {
    username: string;
    password: string;
    engine: string;
    port: number;
    dbname: string;
  };

  return {
    POSTGRES_USER: dbCreds.username,
    POSTGRES_PASSWORD: dbCreds.password,
    POSTGRES_DB: dbCreds.dbname,
    POSTGRES_PORT: String(dbCreds.port),
    POSTGRES_HOST: endpoint,
  };
}

export async function getLandManagementDbConnection() {
  try {
    if (process.env.ENVIRONMENT === 'development') {
      const localEnvironmentDbConnection = {
        POSTGRES_USER: process.env.LM_POSTGRES_USER,
        POSTGRES_PASSWORD: process.env.LM_POSTGRES_PASSWORD,
        POSTGRES_DB: process.env.LM_POSTGRES_DB,
        POSTGRES_PORT: process.env.LM_POSTGRES_PORT,
        POSTGRES_HOST: process.env.LM_POSTGRES_HOST,
      };
      return DB_CONNECTION_SCHEMA.parse(localEnvironmentDbConnection);
    }

    return DB_CONNECTION_SCHEMA.parse(await getLandManagementDBSecrets(secretName));
  } catch (err) {
    if (err instanceof ZodError) {
      logger.error({
        message: 'db connection not found',
        errors: err.errors,
      });
    } else {
      logger.error({
        message: 'unexpected error',
        error: err,
      });
    }

    process.exit(1);
  }
}
