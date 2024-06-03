import { SecretsManager } from 'aws-sdk';

const secretName = process.env.DB_CREDENTIALS_SECRET_NAME!;
const secretsManagerClient = new SecretsManager({});

// Database proxy address
const getDbonectionString = async () => {
  const secret = await secretsManagerClient
    .getSecretValue({
      SecretId: secretName,
    })
    .promise();

  const dbCreds = JSON.parse(secret.SecretString!) as {
    username: string;
    password: string;
    engine: string;
  };

  return `postgres://${dbCreds.username}:${dbCreds.password}@${process.env.DB_CLUSTER_HOST_NAME}:${process.env.DB_CLUSTER_PORT}/${process.env.DB_NAME}`;
};

export { getDbonectionString };
