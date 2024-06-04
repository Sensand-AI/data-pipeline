import { SecretsManager } from 'aws-sdk';

const secretName = process.env.DB_CREDENTIALS_SECRET_NAME!;
const endpoint = process.env.DB_PROXY_ENDPOINT!;

const secretsManagerClient = new SecretsManager({});

export async function getDbConnection() {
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
      ...dbCreds,
      user: dbCreds.username,
      database: dbCreds.dbname,
      host: endpoint,
      ssl: true,
  }
}
