import { AppConfig } from "@sensand/infrastructure/lib/utils/getConfig";
import { Fn, Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import DatadogApiKeySecretStack from "../stacks/common/DatadogApiKeySecretStack";
import EcrStack from "../stacks/common/EcrStack";
import { LambdaStack } from "../stacks/vector-data-uploader/LambdaStack";
import { INGESTION_EVENT_BUS_ARN_OUTPUT_NAME } from "./IngestionStage";
import {
  STORAGE_DATABASE_PROXY_ENDPOINT_OUTPUT_NAME,
  STORAGE_DATABASE_SECRET_ARN_OUTPUT_NAME,
  STORAGE_DATABASE_SECRET_KEY_ARN_OUTPUT_NAME,
  STORAGE_DATABASE_SECRET_NAME_OUTPUT_NAME,
} from "./StorageStage";

export const SERVICE_NAME = "vector-data-uploader";
export const LAMBDA_FUNCTION_NAME = "VectorDataUploader";
export const ECR_REPOSITORY_ARN_OUTPUT_NAME =
  "VectorDataUploader:Ecr:RepositoryArn";
export const VECTOR_DATA_UPLOADER_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME =
  "VectorDataUploader:Lambda:SecurityGroupId";

// NOTE: Currently we are dealing with only one event source/detail type
// If we add multiple event sources or detail types, we can refactor this
export const VECTOR_DATA_UPLOADER_EVENT_SOURCE = "api";
export const VECTOR_DATA_UPLOADER_EVENT_SOURCE_DETAIL_TYPE =
  "vector-data-upload.api.readyToUpload";
const VECTOR_DATA_UPLOADER_S3_BUCKET_NAME = "staging-tulsi-vector-data-test";

export interface VectorDataUploaderStageProps extends StageProps {
  environment: AppConfig["environment"];
  vpcId: AppConfig["vpcId"];
  readonly env: { account: string; region: string };
}

export class VectorDataUploaderStage extends Stage {
  constructor(scope: Construct, id: string, props: VectorDataUploaderStageProps) {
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
      "VectorDataUploaderDatadogApiKeySecretStack",
      {
        secretPrefix: "vector-data-uploader",
        secretName: "datadog_api_key",
        tags: this.getTags(props.environment),
      },
    );

    new LambdaStack(this, "LambdaStack", {
      vpcId: props.vpcId,
      environment: props.environment,
      functionName: LAMBDA_FUNCTION_NAME,
      serviceName: SERVICE_NAME,
      defaultEventBusName: "default",
      datadogApiKeySecretArn: datadogApiKeySecret.apiKeySecret.secret.secretArn,
      datadogApiKeySecretKeyArn:
        datadogApiKeySecret.apiKeySecret.secretsCustomerManagedKey.key.keyArn,
      uploadBucket: VECTOR_DATA_UPLOADER_S3_BUCKET_NAME,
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
          source: [VECTOR_DATA_UPLOADER_EVENT_SOURCE],
          detailType: [VECTOR_DATA_UPLOADER_EVENT_SOURCE_DETAIL_TYPE],
        },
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
  }

  getEnvProps(props: VectorDataUploaderStageProps) {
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
