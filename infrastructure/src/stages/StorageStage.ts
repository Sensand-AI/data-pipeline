import { AppConfig } from "@sensand/infrastructure/lib/utils/getConfig";
import { Fn, Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import path from "path";
import RdsStack from "../stacks/storage/RdsStack";
import { DATA_PROCESSING_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME, NOTEBOOK_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME } from "./DataProcessingStage";
import { FIELD_CLIMATE_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME } from "./FieldClimateStage";
import { DATA_QUERYING_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME } from "./QueryingStage";
import { VECTOR_DATA_UPLOADER_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME } from "./VectorDataUploaderStage";

export const SERVICE_NAME = "storage";
const DATBASE_CODE_PATH = path.join(__dirname, "..", "..", "..", "database");
export const STORAGE_DATABASE_SECRET_ARN_OUTPUT_NAME =
  "DataPipelineDatabaseSecretArn";
export const STORAGE_DATABASE_SECRET_NAME_OUTPUT_NAME =
  "DataPipelineDatabaseSecretName";
export const STORAGE_DATABASE_SECRET_KEY_ARN_OUTPUT_NAME =
  "DataPipelineDatabaseSecretKeyArn";
export const STORAGE_DATABASE_PROXY_ENDPOINT_OUTPUT_NAME =
  "DataPipelineDatabaseProxyEndpoint";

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
      securityGroupIds:
        props.environment === "production"
          ? [
              Fn.importValue(
                DATA_PROCESSING_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME,
              ),
              Fn.importValue(
                DATA_QUERYING_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME,
              ),
              Fn.importValue(
                FIELD_CLIMATE_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME,
              ),
              Fn.importValue(
                NOTEBOOK_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME
              )
            ]
          : [
              Fn.importValue(
                DATA_PROCESSING_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME,
              ),
              Fn.importValue(
                DATA_QUERYING_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME,
              ),
              Fn.importValue(
                VECTOR_DATA_UPLOADER_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME,
              ),
              Fn.importValue(
                FIELD_CLIMATE_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME,
              ),
              Fn.importValue(
                NOTEBOOK_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME
              )
            ],
      databaseCodePath: DATBASE_CODE_PATH,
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
