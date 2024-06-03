import { KeyValue } from "@sensand/infrastructure/lib/resources/aws/compute/ecs";
import Rds from "@sensand/infrastructure/lib/resources/aws/store/rds";
import { Stack } from "aws-cdk-lib";
import { Construct } from "constructs";
import { MigratorCustomResource } from "../../contructs/storage/migrator-custom-resource";
import { Port, Vpc } from "aws-cdk-lib/aws-ec2";

interface RdsStackProps {
  vpcId: string;
  securityGroupIds: string[];
  tags: KeyValue | undefined;
  databaseCodePath: string;
  buildkiteRoleArn?: string;
}

export default class RdsStack extends Stack {
  constructor(scope: Construct, id: string, props: RdsStackProps) {
    super(scope, id, props);

    const apiVpc = Vpc.fromLookup(this, "ApiVpc", {
      vpcId: props.vpcId,
    });

    const rds = new Rds(this, `${id}Rds`, {
      vpc: apiVpc as Vpc,
      defaultDatabaseName: "DataPipeline",
      tags: props.tags || {},
      securityGroupIds: props.securityGroupIds,
      buildkiteRoleArn: props.buildkiteRoleArn,
    });

    const migrator = new MigratorCustomResource(
      this,
      "MigratorCustomResource",
      {
        vpc: apiVpc,
        proxy: rds.proxy,
        dbSecret: rds.secret,
        applicationName: "DataPipeline",
        databaseCodePath: props.databaseCodePath,
      },
    );

    rds.connections.allowFrom(
      migrator,
      Port.tcp(5432),
      "Allow connection from migrator lambda",
    );
  }
}
