import { awscdk } from 'projen';
import { NodePackageManager } from 'projen/lib/javascript';

const project = new awscdk.AwsCdkTypeScriptApp({
    cdkVersion: '2.142.1',
    defaultReleaseBranch: 'main',
    name: 'infrastructure',
    projenrcTs: true,
    minNodeVersion: '20.13.1',
    github: false,
    packageManager: NodePackageManager.NPM,
    deps: [
        '@sensand/infrastructure@0.1.28',
        'lodash',
    ],
    description: "Infrastructure as Code for data-pipeline",
    devDeps: [
        '@types/lodash',
    ],
    packageName: 'infrastructure',
});

project.addScripts({
    ['diff:stag']: 'aws-vault exec senstag -- cdk diff -c environment=staging',
    ['synth:stag']: 'aws-vault exec senstag -- cdk synth -c environment=staging',
    ['deploy:stag']: 'aws-vault exec senstag -- cdk deploy -c environment=staging',
    ['diff:prod']: 'aws-vault exec senprod -- cdk diff -c environment=production',
    ['synth:prod']: 'aws-vault exec senprod -- cdk synth -c environment=production',
    ['deploy:prod']: 'aws-vault exec senprod -- cdk deploy -c environment=production',
});

project.synth();
