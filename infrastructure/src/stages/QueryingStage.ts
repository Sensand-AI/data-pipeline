import { AppConfig } from "@sensand/infrastructure/lib/utils/getConfig";
import { CfnOutput, Fn, Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import {
  STORAGE_DATABASE_PROXY_ENDPOINT_OUTPUT_NAME,
  STORAGE_DATABASE_SECRET_ARN_OUTPUT_NAME,
  STORAGE_DATABASE_SECRET_KEY_ARN_OUTPUT_NAME,
  STORAGE_DATABASE_SECRET_NAME_OUTPUT_NAME,
} from "./StorageStage";
import DatadogApiKeySecretStack from "../stacks/common/DatadogApiKeySecretStack";
import EcrStack from "../stacks/common/EcrStack";
import { LambdaStack } from "../stacks/data-querying/LambdaStack";

export const SERVICE_NAME = "data-querying";
export const LAMBDA_FUNCTION_NAME = "DataQuerying";
export const ECR_REPOSITORY_ARN_OUTPUT_NAME = "DataQuerying:Ecr:RepositoryArn";
export const DATA_QUERYING_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME =
  "DataQuerying:Lambda:SecurityGroupId";

export interface ApplicationsStageProps extends StageProps {
  environment: AppConfig["environment"];
  vpcId: AppConfig["vpcId"];
  readonly env: { account: string; region: string };
}

export class QueryingStage extends Stage {
  constructor(scope: Construct, id: string, props: ApplicationsStageProps) {
    super(scope, id, props);

    new EcrStack(this, "EcrStack", {
      buildkiteRoleArn: Fn.importValue("BuildkiteRoleArn"),
      repositoryName: SERVICE_NAME,
      repositoryArnOutputName: ECR_REPOSITORY_ARN_OUTPUT_NAME,
      tags: this.getTags(props.environment),
      env: this.getEnvProps(props),
    });

    const datadogApiKeySecret = new DatadogApiKeySecretStack(
      this,
      "QueryingDatadogApiKeySecretStack",
      {
        secretPrefix: "data-querying",
        secretName: "datadog_api_key",
        tags: this.getTags(props.environment),
      },
    );

    const queryingLambda = new LambdaStack(this, "QueryingLambdaStack", {
      vpcId: props.vpcId,
      environment: props.environment,
      functionName: LAMBDA_FUNCTION_NAME,
      serviceName: SERVICE_NAME,
      datadogApiKeySecretArn: datadogApiKeySecret.apiKeySecret.secret.secretArn,
      datadogApiKeySecretKeyArn:
        datadogApiKeySecret.apiKeySecret.secretsCustomerManagedKey.key.keyArn,
      ecrRepository: {
        repositoryName: SERVICE_NAME,
        repositoryArn: Fn.importValue(ECR_REPOSITORY_ARN_OUTPUT_NAME),
        imageTag: process.env.IMAGE_TAG || "latest",
      },
      database: {
        secretArn: Fn.importValue(STORAGE_DATABASE_SECRET_ARN_OUTPUT_NAME),
        secretKeyArn: Fn.importValue(
          STORAGE_DATABASE_SECRET_KEY_ARN_OUTPUT_NAME,
        ),
        secretName: Fn.importValue(STORAGE_DATABASE_SECRET_NAME_OUTPUT_NAME),
        endpoint: Fn.importValue(STORAGE_DATABASE_PROXY_ENDPOINT_OUTPUT_NAME),
      },
      tags: this.getTags(props.environment),
      env: this.getEnvProps(props),
    });

    new CfnOutput(queryingLambda, "DataQueryingLambdaFunctionArn", {
      value: queryingLambda.lambda.functionArn,
      exportName: "DataQueryingLambdaFunctionArn",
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
