import { Fn, Stack } from "aws-cdk-lib";
import {
  ApiKey,
  RestApi,
  AwsIntegration,
  MethodOptions,
} from "aws-cdk-lib/aws-apigateway";
import {
  Effect,
  PolicyDocument,
  PolicyStatement,
  Role,
  ServicePrincipal,
} from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";
import {
  INGESTION_EVENT_BUS_ARN_OUTPUT_NAME,
  INGESTION_EVENT_BUS_NAME,
} from "../../stages/IngestionStage";

export default class RestApiStack extends Stack {
  readonly restApi: RestApi;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create REST API
    this.restApi = new RestApi(this, "IngestionApi", {
      restApiName: "IngestionApi",
      deployOptions: {
        tracingEnabled: true,
      },
    });

    // Create permission role with policy to allow the API to put events onto the event bus
    const credentialsRole = new Role(this, "IngestionApiEventRole", {
      assumedBy: new ServicePrincipal("apigateway.amazonaws.com"),
      inlinePolicies: {
        PutEvents: new PolicyDocument({
          statements: [
            new PolicyStatement({
              actions: ["events:PutEvents"],
              effect: Effect.ALLOW,
              resources: [Fn.importValue(INGESTION_EVENT_BUS_ARN_OUTPUT_NAME)],
            }),
          ],
        }),
      },
    });

    // Configure request integration
    const integration = new AwsIntegration({
      service: "events",
      action: "PutEvents",
      integrationHttpMethod: "POST",
      options: {
        credentialsRole,
        integrationResponses: [
          {
            statusCode: "200",
          },
        ],
        requestTemplates: {
          "application/json": `
              #set($context.requestOverride.header.X-Amz-Target = "AWSEvents.PutEvents")
              #set($context.requestOverride.header.Content-Type = "application/x-amz-json-1.1")
              #set($jsonString = $input.json('$[0]'))
              #set($escapedString = $util.escapeJavaScript($jsonString))
              { 
                "Entries": [
                  {
                    "Detail": "$escapedString",
                    "DetailType": "data-processing.NNNCO.readyToProcess",
                    "EventBusName": "${INGESTION_EVENT_BUS_NAME}",
                    "Source":"NNNCo"
                  }
                ]
              }
            `,
        },
      },
    });

    // Add resource
    const resource = this.restApi.root.addResource("events");

    // Configure and add method to the resource
    const options: MethodOptions = {
      methodResponses: [{ statusCode: "200" }],
      apiKeyRequired: true,
      requestParameters: {
        "method.request.header.x-api-key": true,
      },
    };
    resource.addMethod("POST", integration, options);

    // Add usage plan
    const usagePlan = this.restApi.addUsagePlan("IngestionApiUsagePlan", {
      apiStages: [
        {
          stage: this.restApi.deploymentStage,
        },
      ],
    });

    // Create key and add to usage plan
    const key = new ApiKey(this, "IngestionApiKey");
    usagePlan.addApiKey(key);
  }
}
