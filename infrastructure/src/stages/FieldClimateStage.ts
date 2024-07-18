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
import { LambdaStack } from "../stacks/field-climate/LambdaStack";
import { INGESTION_EVENT_BUS_ARN_OUTPUT_NAME } from "./IngestionStage";
import SecretsStack  from "../stacks/common/SecretsStack";

export const SERVICE_NAME = "field-climate";
export const LAMBDA_FUNCTION_NAME = "FieldClimate";
export const ECR_REPOSITORY_ARN_OUTPUT_NAME = "FieldClimate:Ecr:RepositoryArn";
export const FIELD_CLIMATE_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME =
  "FieldClimate:Lambda:SecurityGroupId";
export const SECRETS_PREFIX = `${SERVICE_NAME}`;
export const SECRETS = [
    'FIELD_CLIMATE_PUBLIC_KEY',
    'FIELD_CLIMATE_PRIVATE_KEY',
];
export interface FieldClimateStageProps extends StageProps {
  environment: AppConfig["environment"];
  vpcId: AppConfig["vpcId"];
  readonly env: { account: string; region: string };
}

export class FieldClimateStage extends Stage {
  constructor(scope: Construct, id: string, props: FieldClimateStageProps) {
    super(scope, id, props);

    new EcrStack(this, "EcrStack", {
      buildkiteRoleArn: Fn.importValue("BuildkiteRoleArn"),
      repositoryName: SERVICE_NAME,
      repositoryArnOutputName: ECR_REPOSITORY_ARN_OUTPUT_NAME,
      tags: this.getTags(props.environment),
      env: this.getEnvProps(props),
    });

    new SecretsStack(this, "SecretsStack", {
        buildkiteRoleArn: Fn.importValue("BuildkiteRoleArn"),
        secretsPrefix: SECRETS_PREFIX,
        secrets: SECRETS,
        tags: this.getTags(props.environment),
        env: this.getEnvProps(props),
    });

    const datadogApiKeySecret = new DatadogApiKeySecretStack(
      this,
      "FieldClimateDatadogApiKeySecretStack",
      {
        secretPrefix: "field-climate",
        secretName: "datadog_api_key",
        tags: this.getTags(props.environment),
      },
    );

    const fieldClimateLambda = new LambdaStack(this, "FieldClimateLambdaStack", {
      vpcId: props.vpcId,
      environment: props.environment,
      functionName: LAMBDA_FUNCTION_NAME,
      serviceName: SERVICE_NAME,
      datadogApiKeySecretArn: datadogApiKeySecret.apiKeySecret.secret.secretArn,
      datadogApiKeySecretKeyArn:
        datadogApiKeySecret.apiKeySecret.secretsCustomerManagedKey.key.keyArn,
      fieldClimatePublicApiKeySecretArn: Fn.importValue('SecretsStackSecretFieldClimatePublicKeyCustomerManagedKeyKeyAliasArn'),
      fieldClimatePublicApiKeySecretKeyArn: Fn.importValue('SecretsStackSecretFieldClimatePublicKeyCustomerManagedKeyKeyArn'),
      fieldClimatePrivateApiKeySecretArn: Fn.importValue('SecretsStackSecretFieldClimatePrivateKeyCustomerManagedKeyKeyAliasArn'),
      fieldClimatePrivateApiKeySecretKeyArn: Fn.importValue('SecretsStackSecretFieldClimatePrivateKeyCustomerManagedKeyKeyArn'),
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
      eventSource: {
        eventBus: {
          arn: Fn.importValue(INGESTION_EVENT_BUS_ARN_OUTPUT_NAME),
        },
      },
    });

    new CfnOutput(fieldClimateLambda, "FieldClimateLambdaFunctionArn", {
      value: fieldClimateLambda.lambda.functionArn,
      exportName: "FieldClimateLambdaFunctionArn",
    });
  }

  getEnvProps(props: FieldClimateStageProps) {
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
