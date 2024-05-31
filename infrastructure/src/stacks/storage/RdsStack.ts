import { KeyValue } from "@sensand/infrastructure/lib/resources/aws/compute/ecs";
import Rds from "@sensand/infrastructure/lib/resources/aws/store/rds";
import { Connections, IConnectable, Vpc } from "aws-cdk-lib/aws-ec2";
import { Construct } from "constructs";
import { Stack } from "aws-cdk-lib";

interface RdsStackProps {
  vpcId: string;
  securityGroupIds: string[];
  tags: KeyValue | undefined;
  buildkiteRoleArn?: string;
}

export default class RdsStack extends Stack implements IConnectable {
  private readonly resource: Rds;
  public connections: Connections;

  constructor(scope: Construct, id: string, props: RdsStackProps) {
    super(scope, id, props);

    const apiVpc = Vpc.fromLookup(this, "ApiVpc", {
      vpcId: props.vpcId,
    });

    this.resource = new Rds(this, `${id}Rds`, {
      vpc: apiVpc as Vpc,
      defaultDatabaseName: "DataPipeline",
      tags: props.tags || {},
      securityGroupIds: props.securityGroupIds,
      buildkiteRoleArn: props.buildkiteRoleArn,
    });

    this.connections = this.resource.connections;
  }
}
