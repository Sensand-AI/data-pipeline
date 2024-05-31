import { AppConfig } from "@sensand/infrastructure/lib/utils/getConfig";
import { Fn, Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import EcrStack from "../stacks/data-processing/EcrStack";

export const SERVICE_NAME = "script-running";
export const ECR_REPOSITORY_ARN_OUTPUT_NAME =
  "ScriptRunning:Ecr:RepositoryArn";

export interface ScriptRunningStageProps extends StageProps {
  environment: AppConfig["environment"];
  readonly env: { account: string; region: string };
}

export class ScriptRunningStage extends Stage {
  constructor(scope: Construct, id: string, props: ScriptRunningStageProps) {
    super(scope, id, props);

    new EcrStack(this, "EcrStack", {
      buildkiteRoleArn: Fn.importValue("BuildkiteRoleArn"),
      repositoryName: SERVICE_NAME,
      repositoryArnOutputName: ECR_REPOSITORY_ARN_OUTPUT_NAME,
      tags: this.getTags(props.environment),
      env: this.getEnvProps(props),
    });
  }

  getEnvProps(props: ScriptRunningStageProps) {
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
