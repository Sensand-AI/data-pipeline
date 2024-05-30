import { Stack, StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import Secret from "@sensand/infrastructure/lib/resources/aws/store/secret";
import { KeyValue } from "@sensand/infrastructure/lib/resources/aws/compute/ecs";
import _ from "lodash";

function secretPascalCase(secret: string) {
  return secret
    .split("_")
    .map((word) => _.upperFirst(_.camelCase(word)))
    .join("");
}

interface DatadogApiKeySecretStackProps extends StackProps {
  secretPrefix: string;
  secretName: string;
  tags: KeyValue;
}

export default class DatadogApiKeySecretStack extends Stack {
  public readonly apiKeySecret: Secret;

  constructor(
    scope: Construct,
    id: string,
    props: DatadogApiKeySecretStackProps,
  ) {
    super(scope, id, props);

    const { secretPrefix, secretName, tags } = props;

    this.apiKeySecret = new Secret(
      this,
      `${id}Secret${secretPascalCase(secretName)}`,
      {
        secretName: `${secretPrefix}/${secretName}`,
        secretStringValue: "",
        tags,
      },
    );
  }
}
