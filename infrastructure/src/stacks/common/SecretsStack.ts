import { CfnOutput, Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import Secret from '@sensand/infrastructure/lib/resources/aws/store/secret';
import { KeyValue } from '@sensand/infrastructure/lib/resources/aws/compute/ecs';
import _ from 'lodash';

function secretPascalCase(secret: string) {
    return secret.split('_').map((word) => _.upperFirst(_.camelCase(word))).join('');
}

interface SecretStackProps extends StackProps {
    buildkiteRoleArn: string;
    secretsPrefix: string;
    secrets: string[];
    tags: KeyValue;
}

export default class SecretsStack extends Stack {
    constructor(scope: Construct, id: string, props: SecretStackProps) {
        super(scope, id, props);

        props.secrets.forEach((secretName) => {
            this.createSecret(id, props.secretsPrefix, secretName, props.tags);
        });
    }

    createSecret(id: string, secretsPrefix: string, secretName: string, tags: KeyValue) {
        const secret =  new Secret(
            this,
            `${id}Secret${secretPascalCase(secretName)}`,
            {
                secretName: `${secretsPrefix}/${secretName}`,
                secretStringValue: '',
                tags,
            },
        );

        new CfnOutput(this, `${secretPascalCase(secretName)}SecretArnOutput`, {
            value: secret.secret.secretArn.toString(),
            exportName: `${secretPascalCase(secretName)}SecretArnOutput`,
            description: `${secretPascalCase(secretName)} ARN output`,
          });


        return secret
    }
}
