import { CfnOutput, Stack } from "aws-cdk-lib";
import { EventBus } from "aws-cdk-lib/aws-events";
import { Construct } from "constructs";
import {
  INGESTION_EVENT_BUS_ARN_OUTPUT_NAME,
  INGESTION_EVENT_BUS_NAME,
} from "../../stages/IngestionStage";

export default class EventBusStack extends Stack {
  readonly eventBus: EventBus;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.eventBus = new EventBus(this, "EventBus", {
      eventBusName: INGESTION_EVENT_BUS_NAME,
    });

    new CfnOutput(this, "IngestionEventBusArn", {
      value: this.eventBus.eventBusArn,
      exportName: INGESTION_EVENT_BUS_ARN_OUTPUT_NAME,
    });
  }
}

