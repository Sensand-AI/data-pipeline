import { CfnOutput, Stack } from 'aws-cdk-lib';
import { EventBus } from 'aws-cdk-lib/aws-events';
import { Construct } from 'constructs';

export default class EventBusStack extends Stack {
  readonly eventBus: EventBus;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.eventBus = new EventBus(
      this,
      'EventBus',
      {
        eventBusName: 'data-ingestion-event-bus',
      },
    );

    new CfnOutput(this, 'IngestionEventBusArn', {
      value: this.eventBus.eventBusArn,
      exportName: 'IngestionEventBusArn',
    });
  }
}