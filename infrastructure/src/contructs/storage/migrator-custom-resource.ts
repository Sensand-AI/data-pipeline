import { CustomResource, Duration } from "aws-cdk-lib";
import {
  Connections,
  IConnectable,
  ISecurityGroup,
  IVpc,
  SecurityGroup,
  SubnetType,
} from "aws-cdk-lib/aws-ec2";
import {
  Effect,
  ManagedPolicy,
  PolicyStatement,
  Role,
  ServicePrincipal,
} from "aws-cdk-lib/aws-iam";
import { Architecture, IFunction, Runtime } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { DatabaseProxy } from "aws-cdk-lib/aws-rds";
import { ISecret } from "aws-cdk-lib/aws-secretsmanager";
import { Provider } from "aws-cdk-lib/custom-resources";
import { Construct } from "constructs";
import * as path from "path";
import { computeDirHash } from "./utils";

interface MigratorCustomResourceProps {
  vpc: IVpc;
  proxy: DatabaseProxy;
  dbSecret: ISecret;
  applicationName: string;
  databaseCodePath: string;
}

export class MigratorCustomResource extends Construct implements IConnectable {
  public readonly connections: Connections;

  constructor(
    scope: Construct,
    id: string,
    props: MigratorCustomResourceProps,
  ) {
    super(scope, id);

    const { vpc, proxy, dbSecret, applicationName, databaseCodePath } = props!;

    const { lambdaFunction, lambdaSecurityGroup } = this.createMigrationLambda(
      applicationName,
      databaseCodePath,
      vpc,
      dbSecret,
      proxy,
    );

    this.createCustomResource(proxy, lambdaFunction, databaseCodePath);

    this.connections = new Connections({
      securityGroups: [lambdaSecurityGroup],
    });
  }

  createMigrationLambda(
    applicationName: string,
    databaseCodePath: string,
    vpc: IVpc,
    secret: ISecret,
    proxy: DatabaseProxy,
  ): { lambdaFunction: IFunction; lambdaSecurityGroup: ISecurityGroup } {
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
      resources: [secret.secretArn],
    });

    let secretKeyAccessPolicy;
    if (secret.encryptionKey?.keyArn) {
      secretKeyAccessPolicy = new PolicyStatement({
        effect: Effect.ALLOW,
        actions: ["kms:Decrypt", "kms:DescribeKey"],
        resources: [secret.encryptionKey?.keyArn],
      });
    }

    executionRole.addToPolicy(cloudWatchPolicy);
    executionRole.addToPolicy(secretAccessPolicy);
    if (secretKeyAccessPolicy) {
      executionRole.addToPolicy(secretKeyAccessPolicy);
    }
    executionRole.addManagedPolicy(
      ManagedPolicy.fromAwsManagedPolicyName(
        "service-role/AWSLambdaVPCAccessExecutionRole",
      ),
    );

    const lambdaSecurityGroup = new SecurityGroup(this, "LambdaSecurityGroup", {
      vpc,
      allowAllOutbound: true,
    });

    const lambdaFunction = new NodejsFunction(
      this,
      `${applicationName}-lambda-1`,
      {
        memorySize: 128,
        timeout: Duration.seconds(60),
        runtime: Runtime.NODEJS_20_X,
        architecture: Architecture.ARM_64,
        bundling: {
          commandHooks: {
            beforeBundling: Noop,
            beforeInstall: Noop,
            afterBundling: (_, outputDir: string) => {
              return [
                `mkdir -p ${outputDir}/migrations && cp ${databaseCodePath}/migrations/* ${outputDir}/migrations`,
              ];
            },
          },
        },
        entry: path.join(databaseCodePath, "src/handler.ts"),
        functionName: `${applicationName}-db-migration`,
        handler: "handler",
        role: executionRole,
        vpc: vpc,
        vpcSubnets: vpc.selectSubnets({
          subnetType: SubnetType.PRIVATE_WITH_EGRESS,
        }),
        securityGroups: [lambdaSecurityGroup],
        environment: {
          DB_CREDENTIALS_SECRET_NAME: secret.secretName,
          DB_PROXY_ENDPOINT: proxy.endpoint,
        },
      },
    );

    return { lambdaFunction, lambdaSecurityGroup };
  }

  createCustomResource(
    proxy: DatabaseProxy,
    lambdaFunction: IFunction,
    databaseCodePath: string,
  ) {
    const dbMigrationProvider = new Provider(this, "MyProvider", {
      onEventHandler: lambdaFunction,
    });

    const customResource = new CustomResource(
      this,
      "Custom::DatabaseMigrator",
      {
        serviceToken: dbMigrationProvider.serviceToken,
        resourceType: "Custom::DatabaseMigrator",
        properties: {
          migrationDirectoryHash: computeDirHash(
            path.join(databaseCodePath, "migrations"),
          ),
        },
      },
    );

    customResource.node.addDependency(proxy);
  }
}

const Noop = () => {
  return [];
};
