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
import { Secret } from "aws-cdk-lib/aws-secretsmanager";

interface LambdaStackProps extends StackProps {
  vpcId: string;
  environment: string;
  functionName: string;
  serviceName: string;
  datadogApiKeySecretArn: string;
  datadogApiKeySecretKeyArn: string;
  fieldClimatePublicApiKeySecretArn: string;
  fieldClimatePublicApiKeySecretKeyArn: string;
  fieldClimatePrivateApiKeySecretArn: string;
  fieldClimatePrivateApiKeySecretKeyArn: string;
  database: {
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
  eventSource: {
    eventBus: {
      arn: string;
    };
  };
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
      fieldClimatePublicApiKeySecretArn,
      fieldClimatePublicApiKeySecretKeyArn,
      fieldClimatePrivateApiKeySecretArn,
      fieldClimatePrivateApiKeySecretKeyArn,
      database: {
        secretArn: databaseSecretArn,
        secretKeyArn: databaseSecretKeyArn,
        secretName: databaseSecretName,
        endpoint: databaseEndpoint,
      },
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
        architecture: Architecture.ARM_64,
        memorySize: 1024,
        timeout: Duration.seconds(10),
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
                resources: [datadogApiKeySecretArn, databaseSecretArn, fieldClimatePrivateApiKeySecretArn, fieldClimatePublicApiKeySecretArn],
              }),
            ],
          }),
          decryptSecrets: new PolicyDocument({
            statements: [
              new PolicyStatement({
                actions: ["kms:Decrypt", "kms:DescribeKey"],
                resources: [datadogApiKeySecretKeyArn, databaseSecretKeyArn, fieldClimatePrivateApiKeySecretKeyArn, fieldClimatePublicApiKeySecretKeyArn],
              }),
            ],
          }),
        },
      },
    );

    this._lambda.addEnvironment("ENVIRONMENT", environment);
    this._lambda.addEnvironment("DD_TRACE_ENABLED", "true");
    this._lambda.addEnvironment("DD_APM_ENABLED", "true");
    this._lambda.addEnvironment(
      "DD_API_KEY_SECRET_ARN",
      datadogApiKeySecretArn,
    );
    this._lambda.addEnvironment("DD_SITE", "datadoghq.com");
    this._lambda.addEnvironment("DD_SERVICE", serviceName);
    this._lambda.addEnvironment(
      "DB_CREDENTIALS_SECRET_NAME",
      databaseSecretName,
    );
    this._lambda.addEnvironment("DB_PROXY_ENDPOINT", databaseEndpoint);

    const publicKey = Secret.fromSecretCompleteArn(this, 'PublicKey', fieldClimatePublicApiKeySecretArn);
    this._lambda.addEnvironment("FIELD_CLIMATE_PUBLIC_KEY", publicKey.secretValue.toString());

    const privateKey = Secret.fromSecretCompleteArn(this, 'PrivateKey', fieldClimatePrivateApiKeySecretArn);
    this._lambda.addEnvironment("FIELD_CLIMATE_PRIVATE_KEY", privateKey.secretValue.toString());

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
      schedule: Schedule.rate(Duration.minutes(10))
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
