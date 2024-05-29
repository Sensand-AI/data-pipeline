import { AppConfig } from '@sensand/infrastructure/lib/utils/getConfig';
import { Stage, StageProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import EventBusStack from '../stacks/ingestion/EventBusStack';

export interface IngestionStageProps extends StageProps {
  environment: AppConfig['environment'];
  vpcId: AppConfig['vpcId'];
  readonly env: { account: string; region: string };
}

export const SERVICE_NAME = 'ingestion';

export class IngestionStage extends Stage {
  constructor(scope: Construct, id: string, props: IngestionStageProps) {
    super(scope, id, props);

    new EventBusStack(this, 'EventBus');
  }

  getEnvProps(props: IngestionStageProps) {
    return {
      account: props.env.account,
      region: props.env.region,
      environment: props.environment,
    };
  }

  getTags(environment: AppConfig['environment']) {
    return {
      'sensand:costAllocation:environment': environment,
      'sensand:costAllocation:service': SERVICE_NAME,
      'sensand:costAllocation:owner': 'Engineering',
    };
  }
}
