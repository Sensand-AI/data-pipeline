import { AppConfig } from "@sensand/infrastructure/lib/utils/getConfig";
import { Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import RdsStack from "../stacks/storage/RdsStack";

export const SERVICE_NAME = "storage";

export interface StorageStageProps extends StageProps {
  environment: AppConfig["environment"];
  vpcId: AppConfig["vpcId"];
  readonly env: { account: string; region: string };
}

export class StorageStage extends Stage {
  constructor(scope: Construct, id: string, props: StorageStageProps) {
    super(scope, id, props);

    new RdsStack(this, "DataPipelineRdsStack", {
      vpcId: props.vpcId,
      securityGroupIds: [],
      tags: this.getTags(props.environment),
    });
  }

  getEnvProps(props: StorageStageProps) {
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
