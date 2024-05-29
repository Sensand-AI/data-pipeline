import App from '@sensand/infrastructure/lib/app';
import getConfig from '@sensand/infrastructure/lib/utils/getConfig';
import { IngestionStage } from './stages/IngestionStage';

const config = getConfig();
const app = App.getInstance();

if (config.environment === 'staging' || config.environment === 'production') {
  new IngestionStage(app, 'Ingestion', {
    environment: config.environment,
    vpcId: config.vpcId,
    env: {
      account: config.account,
      region: config.region,
    },
  });
}

app.synth();
