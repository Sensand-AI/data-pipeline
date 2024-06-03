import {
  CdkCustomResourceEvent,
  CdkCustomResourceResponse,
  Context,
} from 'aws-lambda';
import runner from 'node-pg-migrate';
import { getDbConnection } from './utils/connection-string';

export const handler = async (
  event: CdkCustomResourceEvent,
  context: Context,
): Promise<CdkCustomResourceResponse> => {
  const resp: CdkCustomResourceResponse = {
    StackId: event.StackId,
    RequestId: event.RequestId,
    LogicalResourceId: event.LogicalResourceId,
    PhysicalResourceId: context.logGroupName,
  };

  if (event.RequestType == 'Delete') {
    return {
      ...resp,
      Status: 'SUCCESS',
      Data: { Result: 'None' },
    };
  }

  try {
    console.log('Starting migrations')
    const connection = await getDbConnection();

    const migrationResult = await runner({
      databaseUrl: connection,
      migrationsTable: 'migration-table',
      dir: `${__dirname}/migrations`,
      direction: 'up',
      verbose: true,
    });
    console.log(JSON.stringify(migrationResult))

    const nbOfExecutedScripts = migrationResult.length;

    console.log('SUCCESS')

    return {
      ...resp,
      Status: 'SUCCESS',
      Data: { Result: nbOfExecutedScripts },
    };
  } catch (error) {
    console.log(error);
    if (error instanceof Error) {
      resp.Reason = error.message;
    }
    return {
      ...resp,
      Status: 'FAILED',
      Data: { Result: error },
    };
  }
};

