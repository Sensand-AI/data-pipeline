import { Architecture, DockerImageCode } from "aws-cdk-lib/aws-lambda";
import { Duration, Stack, StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import { LambdaFunctionWithContainer } from "@sensand/infrastructure/lib/resources/aws/compute/lambda";
import { PolicyDocument, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Repository } from "aws-cdk-lib/aws-ecr";

interface LambdaStackProps extends StackProps {
  environment: string;
  functionName: string;
  serviceName: string;
  datadogApiKeySecretArn: string;
  datadogApiKeySecretKeyArn: string;
  ecrRepository: {
    repositoryName: string;
    repositoryArn: string;
    imageTag: string;
  };
}

export class LambdaStack extends Stack {
  constructor(scope: Construct, id: string, props: LambdaStackProps) {
    super(scope, id, props);
    const {
      environment,
      functionName,
      serviceName,
      ecrRepository,
      datadogApiKeySecretArn,
      datadogApiKeySecretKeyArn,
    } = props;

    const ecrRepo = Repository.fromRepositoryAttributes(
      this,
      `${id}EcrRepository`,
      ecrRepository,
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
        timeout: Duration.seconds(10),
        inlinePolicy: {
          readSecrets: new PolicyDocument({
            statements: [
              new PolicyStatement({
                actions: [
                  "secretsmanager:GetSecretValue",
                  "secretsmanager:DescribeSecret",
                ],
                resources: [datadogApiKeySecretArn],
              }),
            ],
          }),
          decryptSecrets: new PolicyDocument({
            statements: [
              new PolicyStatement({
                actions: ["kms:Decrypt", "kms:DescribeKey"],
                resources: [datadogApiKeySecretKeyArn],
              }),
            ],
          }),
        },
      },
    );

    lambda.addEnvironment("ENVIRONMENT", environment);
    lambda.addEnvironment("DD_TRACE_ENABLED", "true");
    lambda.addEnvironment("DD_APM_ENABLED", "true");
    lambda.addEnvironment("DD_API_KEY_SECRET_ARN", datadogApiKeySecretArn);
    lambda.addEnvironment("DD_SITE", "datadoghq.com");
    lambda.addEnvironment("DD_SERVICE", serviceName);

    // Set the log level to DEBUG in the staging environment.
    // This is useful for debugging the Datadog Lambda extension.
    if (environment === "staging") {
      lambda.addEnvironment("DD_LOG_LEVEL", "WARN");
    } else {
      lambda.addEnvironment("DD_LOG_LEVEL", "ERROR");
    }
  }
}
