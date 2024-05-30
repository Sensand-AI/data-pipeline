import Ecr from "@sensand/infrastructure/lib/resources/aws/constant/ecr";
import { CfnOutput, Stack, StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";

interface EcrStackProps extends StackProps {
  buildkiteRoleArn: string;
  repositoryName: string;
  repositoryArnOutputName: string;
}

export default class EcrStack extends Stack {
  readonly repository: Ecr;
  private outputs: CfnOutput[] = [];

  constructor(scope: Construct, id: string, props: EcrStackProps) {
    super(scope, id, props);

    this.repository = new Ecr(this, "Ecr", {
      repositoryName: props.repositoryName,
      assumeRoles: [],
      buildkiteRoleArn: props.buildkiteRoleArn,
      tags: props.tags,
    });

    this.outputs.push(
      new CfnOutput(this, props.repositoryArnOutputName.replace(/:/gi, '-'), {
        value: this.repository.repositoryArn,
        exportName: props.repositoryArnOutputName,
      }),
    );
  }
}
