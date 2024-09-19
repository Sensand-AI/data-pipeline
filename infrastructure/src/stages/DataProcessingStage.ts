import { AppConfig } from "@sensand/infrastructure/lib/utils/getConfig";
import { Fn, Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import DatadogApiKeySecretStack from "../stacks/common/DatadogApiKeySecretStack";
import EcrStack from "../stacks/common/EcrStack";
import { LambdaStack } from "../stacks/data-processing/LambdaStack";
import { INGESTION_EVENT_BUS_ARN_OUTPUT_NAME } from "./IngestionStage";
import {
  STORAGE_DATABASE_PROXY_ENDPOINT_OUTPUT_NAME,
  STORAGE_DATABASE_SECRET_ARN_OUTPUT_NAME,
  STORAGE_DATABASE_SECRET_KEY_ARN_OUTPUT_NAME,
  STORAGE_DATABASE_SECRET_NAME_OUTPUT_NAME,
} from "./StorageStage";

export const SERVICE_NAME = "data-processing";
export const LAMBDA_FUNCTION_NAME = "DataProcessing";
export const ECR_REPOSITORY_ARN_OUTPUT_NAME =
  "DataProcessing:Ecr:RepositoryArn";
export const DATA_PROCESSING_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME =
  "DataProcessing:Lambda:SecurityGroupId";
export const NOTEBOOK_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME = "NotebookExecutorStackLambdaSecurityGroupId"

// NOTE: Currently we are dealing with only one event source/detail type
// If we add multiple event sources or detail types, we can refactor this
export const DATA_PROCESSING_EVENT_SOURCE = "NNNCo";
export const DATA_PROCESSING_EVENT_SOURCE_DETAIL_TYPE =
  "data-processing.NNNCO.readyToProcess";

export interface ApplicationsStageProps extends StageProps {
  environment: AppConfig["environment"];
  vpcId: AppConfig["vpcId"];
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

    const datadogApiKeySecret = new DatadogApiKeySecretStack(
      this,
      "DatadogApiKeySecretStack",
      {
        secretPrefix: "data-processing",
        secretName: "datadog_api_key",
        tags: this.getTags(props.environment),
      },
    );

    new LambdaStack(this, "LambdaStack", {
      vpcId: props.vpcId,
      environment: props.environment,
      functionName: "DataProcessing",
      serviceName: SERVICE_NAME,
      datadogApiKeySecretArn: datadogApiKeySecret.apiKeySecret.secret.secretArn,
      datadogApiKeySecretKeyArn:
        datadogApiKeySecret.apiKeySecret.secretsCustomerManagedKey.key.keyArn,
      ecrRepository: {
        repositoryName: SERVICE_NAME,
        repositoryArn: Fn.importValue(ECR_REPOSITORY_ARN_OUTPUT_NAME),
        imageTag: process.env.IMAGE_TAG || "latest",
      },
      eventSource: {
        eventBus: {
          arn: Fn.importValue(INGESTION_EVENT_BUS_ARN_OUTPUT_NAME),
        },
        pattern: {
          source: [DATA_PROCESSING_EVENT_SOURCE],
          detailType: [DATA_PROCESSING_EVENT_SOURCE_DETAIL_TYPE],
        },
      },
      pipelineDatabase: {
        secretArn: Fn.importValue(STORAGE_DATABASE_SECRET_ARN_OUTPUT_NAME),
        secretKeyArn: Fn.importValue(
          STORAGE_DATABASE_SECRET_KEY_ARN_OUTPUT_NAME,
        ),
        secretName: Fn.importValue(STORAGE_DATABASE_SECRET_NAME_OUTPUT_NAME),
        endpoint: Fn.importValue(STORAGE_DATABASE_PROXY_ENDPOINT_OUTPUT_NAME),
      },
      landManagementDatabase: {
        secretArn: Fn.importValue('ExampleAPICredentialsSecretArn'),
        secretKeyArn: Fn.importValue('ExampleAPICredentialsCustomerManagedKeyKeyArn'),
        secretName:'ExampleAPICredentials',
        endpoint: Fn.importValue('ExampleAPIProxyEndpoint'),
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
