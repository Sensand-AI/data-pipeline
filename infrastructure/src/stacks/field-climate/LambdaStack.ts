import { LambdaFunctionWithContainer } from "@sensand/infrastructure/lib/resources/aws/compute/lambda";
import { CfnOutput, Duration, Stack, StackProps } from "aws-cdk-lib";
import { SecurityGroup, SubnetType, Vpc } from "aws-cdk-lib/aws-ec2";
import { Repository } from "aws-cdk-lib/aws-ecr";
import {
  ManagedPolicy,
  PolicyDocument,
  PolicyStatement,
} from "aws-cdk-lib/aws-iam";
import { Architecture, DockerImageCode } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { FIELD_CLIMATE_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME } from "../../stages/FieldClimateStage";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { Queue } from "aws-cdk-lib/aws-sqs";
import * as targets from "aws-cdk-lib/aws-events-targets";

interface LambdaStackProps extends StackProps {
  vpcId: string;
  environment: string;
  functionName: string;
  serviceName: string;
  datadogApiKeySecretArn: string;
  datadogApiKeySecretKeyArn: string;
  pipelineDatabase: {
    secretArn: string;
    secretKeyArn: string;
    secretName: string;
    endpoint: string;
  };
  landManagementDatabase: {
    secretArn: string;
    secretKeyArn: string;
    secretName: string;
    endpoint: string;
  };
  ecrRepository: {
    repositoryName: string;
    repositoryArn: string;
    imageTag: string;
  };
  apiEncryptionWrapperKeyArn: string;
}

export class LambdaStack extends Stack {
  private _lambda: LambdaFunctionWithContainer;

  public readonly securityGroup: SecurityGroup;

  constructor(scope: Construct, id: string, props: LambdaStackProps) {
    super(scope, id, props);
    const {
      vpcId,
      environment,
      functionName,
      serviceName,
      ecrRepository,
      datadogApiKeySecretArn,
      datadogApiKeySecretKeyArn,
      pipelineDatabase: {
        secretArn: pipelineDatabaseSecretArn,
        secretKeyArn: pipelineDatabaseSecretKeyArn,
        secretName: pipelineDatabaseSecretName,
        endpoint: pipelineDatabaseEndpoint,
      },
      landManagementDatabase: {
        secretArn: landManagementDatabaseSecretArn,
        secretKeyArn: landManagementDatabaseSecretKeyArn,
        secretName: landManagementDatabaseSecretName,
        endpoint: landManagementDatabaseEndpoint,
      },
      apiEncryptionWrapperKeyArn,
    } = props;

    const ecrRepo = Repository.fromRepositoryAttributes(
      this,
      `${id}EcrRepository`,
      ecrRepository,
    );

    const apiVpc = Vpc.fromLookup(this, "ApiVpc", {
      vpcId: vpcId,
    });

    this.securityGroup = new SecurityGroup(this, "LambdaSecurityGroup", {
      vpc: apiVpc,
      allowAllOutbound: true,
    });

    new CfnOutput(
      this,
      FIELD_CLIMATE_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME.replace(/:/gi, ""),
      {
        value: this.securityGroup.securityGroupId,
        exportName: FIELD_CLIMATE_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME,
        description: "FieldClimate Lambda Security Group Id",
      },
    );

    this._lambda = new LambdaFunctionWithContainer(
      this,
      `${id}LambdaFunction`,
      {
        functionName,
        code: DockerImageCode.fromEcr(ecrRepo, {
          tagOrDigest: ecrRepository.imageTag,
        }),
        architecture: Architecture.X86_64,
        memorySize: 1024,
        timeout: Duration.seconds(60),
        vpc: apiVpc,
        vpcSubnets: apiVpc.selectSubnets({
          subnetType: SubnetType.PRIVATE_WITH_EGRESS,
        }),
        securityGroups: [this.securityGroup],
        managedPolicies: [
          ManagedPolicy.fromAwsManagedPolicyName(
            "service-role/AWSLambdaVPCAccessExecutionRole",
          ),
        ],
        inlinePolicy: {
          readSecrets: new PolicyDocument({
            statements: [
              new PolicyStatement({
                actions: [
                  "secretsmanager:GetSecretValue",
                  "secretsmanager:DescribeSecret",
                ],
                resources: [datadogApiKeySecretArn, pipelineDatabaseSecretArn, landManagementDatabaseSecretArn],
              }),
            ],
          }),
          decryptSecrets: new PolicyDocument({
            statements: [
              new PolicyStatement({
                actions: ["kms:Decrypt", "kms:DescribeKey"],
                resources: [datadogApiKeySecretKeyArn, pipelineDatabaseSecretKeyArn, landManagementDatabaseSecretKeyArn],
              }),
            ],
          }),
          decryptKms: new PolicyDocument({
            statements: [
              new PolicyStatement({
                actions: ["kms:Decrypt", "kms:DescribeKey"],
                resources: [apiEncryptionWrapperKeyArn],
              }),
            ],
          }),
        },
      },
    );

    this._lambda.addEnvironment("DD_TRACE_ENABLED", "true");
    this._lambda.addEnvironment("DD_APM_ENABLED", "true");
    this._lambda.addEnvironment(
      "DD_API_KEY_SECRET_ARN",
      datadogApiKeySecretArn,
    );
    this._lambda.addEnvironment("DD_SITE", "datadoghq.com");
    this._lambda.addEnvironment("DD_SERVICE", serviceName);
    this._lambda.addEnvironment("DD_ENV", environment);

    this._lambda.addEnvironment("ENVIRONMENT", environment);
    this._lambda.addEnvironment("NODE_ENV", "production");
    this._lambda.addEnvironment(
      "DB_CREDENTIALS_SECRET_NAME",
      pipelineDatabaseSecretName,
    );
    this._lambda.addEnvironment("DB_PROXY_ENDPOINT", pipelineDatabaseEndpoint);
    this._lambda.addEnvironment(
      "LM_DB_CREDENTIALS_SECRET_NAME",
      landManagementDatabaseSecretName,
    );
    this._lambda.addEnvironment("LM_DB_PROXY_ENDPOINT", landManagementDatabaseEndpoint);
    this._lambda.addEnvironment("API_ENCRYPTION_WRAPPER_KEY_ARN", apiEncryptionWrapperKeyArn);

    // Set the log level to DEBUG in the staging environment.
    // This is useful for debugging the Datadog Lambda extension.
    if (environment === "staging") {
      this._lambda.addEnvironment("DD_LOG_LEVEL", "WARN");
    } else {
      this._lambda.addEnvironment("DD_LOG_LEVEL", "ERROR");
    }
   
    this.addEventSource(this._lambda);
  }

  private addEventSource(
    fn: LambdaFunctionWithContainer,
  ) {

    const rule = new Rule(this, "FieldClimateScheduleRule", {
      schedule: Schedule.rate(Duration.minutes(60))
    });

    const queue = new Queue(this, "FieldClimateDeadLetterQueue");

    rule.addTarget(
      new targets.LambdaFunction(fn, {
        deadLetterQueue: queue,
        maxEventAge: Duration.hours(2),
        retryAttempts: 5,
      }),
    );
  }

  get lambda(): LambdaFunctionWithContainer {
    return this._lambda;
  }
}
