import { LambdaFunctionWithContainer } from "@sensand/infrastructure/lib/resources/aws/compute/lambda";
import { Duration, Stack, StackProps } from "aws-cdk-lib";
import { SecurityGroup, SubnetType, Vpc } from "aws-cdk-lib/aws-ec2";
import { Repository } from "aws-cdk-lib/aws-ecr";
import { EventBus, Rule } from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";
import {
  Effect,
  ManagedPolicy,
  PolicyStatement,
  Role,
  ServicePrincipal,
} from "aws-cdk-lib/aws-iam";
import { Architecture, DockerImageCode } from "aws-cdk-lib/aws-lambda";
import { Queue } from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";

interface LambdaStackProps extends StackProps {
  vpcId: string;
  environment: string;
  functionName: string;
  serviceName: string;
  datadogApiKeySecretArn: string;
  datadogApiKeySecretKeyArn: string;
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

    this.securityGroup = new SecurityGroup(this, "LambdaSecurityGroup", {
      vpc: apiVpc,
      allowAllOutbound: true,
    });

    // Create role into another funcation
    const executionRole = new Role(this, "LambdaExecutionRole", {
      assumedBy: new ServicePrincipal("lambda.amazonaws.com"),
    });

    const cloudWatchPolicy = new PolicyStatement({
      effect: Effect.ALLOW,
      actions: [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents",
      ],
      resources: ["arn:aws:logs:*:*:*"],
    });

    const secretAccessPolicy = new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["secretsmanager:GetSecretValue"],
      resources: [datadogApiKeySecretArn, databaseSecretArn],
    });

    const secretKeyAccessPolicy = new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["kms:Decrypt", "kms:DescribeKey"],
      resources: [datadogApiKeySecretKeyArn, databaseSecretKeyArn],
    });

    executionRole.addToPolicy(cloudWatchPolicy);
    executionRole.addToPolicy(secretAccessPolicy);
    executionRole.addToPolicy(secretKeyAccessPolicy);
    executionRole.addManagedPolicy(
      ManagedPolicy.fromAwsManagedPolicyName(
        "service-role/AWSLambdaVPCAccessExecutionRole",
      ),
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
        role: executionRole,
      },
    );

    lambda.addEnvironment("ENVIRONMENT", environment);
    lambda.addEnvironment("NODE_ENV", "production");
    lambda.addEnvironment("DD_TRACE_ENABLED", "true");
    lambda.addEnvironment("DD_APM_ENABLED", "true");
    lambda.addEnvironment("DD_API_KEY_SECRET_ARN", datadogApiKeySecretArn);
    lambda.addEnvironment("DD_SITE", "datadoghq.com");
    lambda.addEnvironment("DD_SERVICE", serviceName);
    lambda.addEnvironment("DB_CREDENTIALS_SECRET_NAME", databaseSecretName);
    lambda.addEnvironment("DB_PROXY_ENDPOINT", databaseEndpoint);

    // Set the log level to DEBUG in the staging environment.
    // This is useful for debugging the Datadog Lambda extension.
    if (environment === "staging") {
      lambda.addEnvironment("DD_LOG_LEVEL", "WARN");
    } else {
      lambda.addEnvironment("DD_LOG_LEVEL", "ERROR");
    }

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

    const rule = new Rule(this, "DataProcessingRule", {
      eventPattern: pattern,
      eventBus: eventBus,
    });

    const queue = new Queue(this, "DataProcessingDeadLetterQueue");

    rule.addTarget(
      new targets.LambdaFunction(fn, {
        deadLetterQueue: queue,
        maxEventAge: Duration.hours(2),
        retryAttempts: 5,
      }),
    );
  }
}
