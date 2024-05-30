import { AppConfig } from "@sensand/infrastructure/lib/utils/getConfig";
import { Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import EventBusStack from "../stacks/ingestion/EventBusStack";
import RestApiStack from "../stacks/ingestion/RestApiStack";

export const INGESTION_EVENT_BUS_NAME = "data-ingestion-event-bus";
export const INGESTION_EVENT_BUS_ARN_OUTPUT_NAME = "IngestionEventBusArn";
export const SERVICE_NAME = "ingestion";

export interface IngestionStageProps extends StageProps {
  environment: AppConfig["environment"];
  vpcId: AppConfig["vpcId"];
  readonly env: { account: string; region: string };
}

export class IngestionStage extends Stage {
  constructor(scope: Construct, id: string, props: IngestionStageProps) {
    super(scope, id, props);

    new EventBusStack(this, "EventBusStack");

    new RestApiStack(this, "RestApiStack");
  }

  getEnvProps(props: IngestionStageProps) {
    return {
      account: props.env.account,
      region: props.env.region,
      environment: props.environment,
    };
  }

  getTags(environment: AppConfig["environment"]) {
    return {
      "sensand:costAllocation:environment": environment,
      "sensand:costAllocation:service": SERVICE_NAME,
      "sensand:costAllocation:owner": "Engineering",
    };
  }
}
