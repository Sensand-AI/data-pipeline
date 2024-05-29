import { AppConfig } from "@sensand/infrastructure/lib/utils/getConfig";
import { Fn, Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import EcrStack from "../stacks/data-processing/EcrStack";
import { LambdaStack } from "../stacks/data-processing/LambdaStack";
import DatadogApiKeySecretStack from "../stacks/data-processing/DatadogApiKeySecretStack";

export const SERVICE_NAME = "data-processing";
export const LAMBDA_FUNCTION_NAME = "DataProcessing";
export const ECR_REPOSITORY_ARN_OUTPUT_NAME = "DataProcessing:Ecr:RepositoryArn";

export interface ApplicationsStageProps extends StageProps {
  environment: AppConfig["environment"];
  // Probably need it for lambda though
  // vpcId: AppConfig['vpcId'];
  readonly env: { account: string; region: string };
}

export class DataProcessingStage extends Stage {
  constructor(scope: Construct, id: string, props: ApplicationsStageProps) {
    super(scope, id, props);

    new EcrStack(this, "EcrStack", {
      buildkiteRoleArn: Fn.importValue("BuildkiteRoleArn"),
      repositoryName: SERVICE_NAME,
      repositoryArnOutputName: ECR_REPOSITORY_ARN_OUTPUT_NAME,
      tags: this.getTags(props.environment),
      env: this.getEnvProps(props),
    });

    const datadogApiKeySecret = new DatadogApiKeySecretStack(this, "DatadogApiKeySecretStack", {
        secretPrefix: "data-processing",
        secretName: "datadog_api_key",
        tags: this.getTags(props.environment),
    });

    new LambdaStack(this, "LambdaStack", {
      environment: props.environment,
      functionName: "DataProcessing",
      serviceName: SERVICE_NAME,
      datadogApiKeySecretArn: datadogApiKeySecret.apiKeySecret.secret.secretArn,
      datadogApiKeySecretKeyArn: datadogApiKeySecret.apiKeySecret.secretsCustomerManagedKey.key.keyArn,
      ecrRepository: {
        repositoryArn: Fn.importValue(ECR_REPOSITORY_ARN_OUTPUT_NAME),
        repositoryName: SERVICE_NAME,
      },
      tags: this.getTags(props.environment),
      env: this.getEnvProps(props),
    });
  }

  getEnvProps(props: ApplicationsStageProps) {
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
