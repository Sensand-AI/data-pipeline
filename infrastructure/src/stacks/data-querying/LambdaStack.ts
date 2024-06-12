import { LambdaFunctionWithContainer } from "@sensand/infrastructure/lib/resources/aws/compute/lambda";
import { Duration, Stack, StackProps } from "aws-cdk-lib";
import { Repository } from "aws-cdk-lib/aws-ecr";
import { PolicyDocument, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Architecture, DockerImageCode } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";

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
  private _lambda: LambdaFunctionWithContainer;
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

    this._lambda.addEnvironment("ENVIRONMENT", environment);
    this._lambda.addEnvironment("DD_TRACE_ENABLED", "true");
    this._lambda.addEnvironment("DD_APM_ENABLED", "true");
    this._lambda.addEnvironment(
      "DD_API_KEY_SECRET_ARN",
      datadogApiKeySecretArn,
    );
    this._lambda.addEnvironment("DD_SITE", "datadoghq.com");
    this._lambda.addEnvironment("DD_SERVICE", serviceName);

    // Set the log level to DEBUG in the staging environment.
    // This is useful for debugging the Datadog Lambda extension.
    if (environment === "staging") {
      this._lambda.addEnvironment("DD_LOG_LEVEL", "WARN");
    } else {
      this._lambda.addEnvironment("DD_LOG_LEVEL", "ERROR");
    }
    // TODO: create an output
  }

  get lambda(): LambdaFunctionWithContainer {
    return this._lambda;
  }
}
