import { LambdaFunctionWithContainer } from "@sensand/infrastructure/lib/resources/aws/compute/lambda";
import { CfnOutput, Duration, Stack, StackProps } from "aws-cdk-lib";
import { SecurityGroup, SubnetType, Vpc } from "aws-cdk-lib/aws-ec2";
import { Repository } from "aws-cdk-lib/aws-ecr";
import { EventBus, Rule } from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";
import {
  ManagedPolicy,
  PolicyDocument,
  PolicyStatement,
} from "aws-cdk-lib/aws-iam";
import { Architecture, DockerImageCode } from "aws-cdk-lib/aws-lambda";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";
import { VECTOR_DATA_UPLOADER_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME } from "../../stages/VectorDataUploaderStage";

interface LambdaStackProps extends StackProps {
  vpcId: string;
  environment: string;
  functionName: string;
  serviceName: string;
  datadogApiKeySecretArn: string;
  datadogApiKeySecretKeyArn: string;
  uploadBucket: string;
  defaultEventBusName: string;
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
    pattern: {
      source: string[];
      detailType: string[];
    };
  };
}

export class LambdaStack extends Stack {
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
      uploadBucket,
      defaultEventBusName,
      database: {
        secretArn: databaseSecretArn,
        secretKeyArn: databaseSecretKeyArn,
        secretName: databaseSecretName,
        endpoint: databaseEndpoint,
      },
    } = props;

    const apiVpc = Vpc.fromLookup(this, "ApiVpc", {
      vpcId: vpcId,
    });

    const ecrRepo = Repository.fromRepositoryAttributes(
      this,
      `${id}EcrRepository`,
      ecrRepository,
    );

    const defaultEventBus = EventBus.fromEventBusName(
      this,
      "DefaultEventBus",
      defaultEventBusName,
    );

    this.securityGroup = new SecurityGroup(this, "LambdaSecurityGroup", {
      vpc: apiVpc,
      allowAllOutbound: true,
    });

    new CfnOutput(
      this,
      VECTOR_DATA_UPLOADER_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME.replace(
        /:/gi,
        "",
      ),
      {
        value: this.securityGroup.securityGroupId,
        exportName: VECTOR_DATA_UPLOADER_LAMBDA_SECURITY_GROUP_ID_OUTPUT_NAME,
        description: "VectorDataUploaderStage Lambda Security Group Id",
      },
    );

    const lambda = new LambdaFunctionWithContainer(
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
                resources: [datadogApiKeySecretArn, databaseSecretArn],
              }),
            ],
          }),
          decryptSecrets: new PolicyDocument({
            statements: [
              new PolicyStatement({
                actions: ["kms:Decrypt", "kms:DescribeKey"],
                resources: [datadogApiKeySecretKeyArn, databaseSecretKeyArn],
              }),
            ],
          }),
          readBucket: new PolicyDocument({
            statements: [
              new PolicyStatement({
                actions: [
                  "s3:ListObjects",
                  "s3:GetObject",
                  "s3:GetObjectVersion",
                  "s3:ListBucket",
                ],
                resources: [
                  `arn:aws:s3:::${uploadBucket}/*`,
                  `arn:aws:s3:::${uploadBucket}`,
                ],
              }),
            ],
          }),
          defaultEventBusPutEvents: new PolicyDocument({
            statements: [
              new PolicyStatement({
                actions: ["events:PutEvents"],
                resources: [defaultEventBus.eventBusArn],
              }),
            ],
          }),
        },
      },
    );

    // Set the Datadog environment variables.
    lambda.addEnvironment("DD_TRACE_ENABLED", "true");
    lambda.addEnvironment("DD_APM_ENABLED", "true");
    lambda.addEnvironment("DD_API_KEY_SECRET_ARN", datadogApiKeySecretArn);
    lambda.addEnvironment("DD_SITE", "datadoghq.com");
    lambda.addEnvironment("DD_SERVICE", serviceName);
    lambda.addEnvironment("DD_ENV", environment);
    // Set the log level to DEBUG in the staging environment.
    // This is useful for debugging the Datadog Lambda extension.
    if (environment === "staging") {
      lambda.addEnvironment("DD_LOG_LEVEL", "WARN");
    } else {
      lambda.addEnvironment("DD_LOG_LEVEL", "ERROR");
    }

    // Set the lambda environment variables.
    lambda.addEnvironment("NODE_ENV", "production");
    lambda.addEnvironment("ENVIRONMENT", environment);
    lambda.addEnvironment("IS_DEV", "False");
    lambda.addEnvironment(
      "VECTOR_DATA_UPLOADER_DB_PROXY_ENDPOINT",
      databaseEndpoint,
    );
    lambda.addEnvironment(
      "VECTOR_DATA_UPLOADER_DB_CREDENTIALS_SECRET_NAME",
      databaseSecretName,
    );
    lambda.addEnvironment("VECTOR_DATA_UPLOADER_S3_BUCKET", uploadBucket);

    this.addEventSource(props.eventSource, lambda);
  }

  private addEventSource(
    {
      pattern,
      eventBus: { arn: eventBusArn },
    }: LambdaStackProps["eventSource"],
    fn: LambdaFunctionWithContainer,
  ) {
    const eventBus = EventBus.fromEventBusArn(this, "EventBus", eventBusArn);

    const rule = new Rule(this, "VectorDataUploaderRule", {
      eventPattern: pattern,
      eventBus: eventBus,
    });

    const queue = new Queue(this, "VectorDataUploaderDeadLetterQueue");

    rule.addTarget(
      new targets.LambdaFunction(fn, {
        deadLetterQueue: queue,
        maxEventAge: Duration.hours(2),
        retryAttempts: 5,
      }),
    );
  }
}
