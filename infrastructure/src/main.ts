import App from "@sensand/infrastructure/lib/app";
import getConfig from "@sensand/infrastructure/lib/utils/getConfig";
import { DataProcessingStage } from "./stages/DataProcessingStage";
import { IngestionStage } from "./stages/IngestionStage";
import { StorageStage } from "./stages/StorageStage";
import { QueryingStage } from "./stages/QueryingStage";
import { VectorDataUploaderStage } from "./stages/VectorDataUploaderStage";
import { FieldClimateStage } from "./stages/FieldClimateStage";

const config = getConfig();
const app = App.getInstance();

if (config.environment === "staging" || config.environment === "production") {
  new IngestionStage(app, "Ingestion", {
    environment: config.environment,
    // vpcId: config.vpcId,
    env: {
      account: config.account,
      region: config.region,
    },
  });

  new DataProcessingStage(app, "DataProcessing", {
    environment: config.environment,
    vpcId: config.vpcId,
    env: {
      account: config.account,
      region: config.region,
    },
  });

  new StorageStage(app, "Storage", {
    environment: config.environment,
    vpcId: config.vpcId,

    env: {
      account: config.account,
      region: config.region,
    },
  });

  new QueryingStage(app, "Querying", {
    environment: config.environment,
    vpcId: config.vpcId,
    env: {
      account: config.account,
      region: config.region,
    },
  });

  new VectorDataUploaderStage(app, "VectorDataUploader", {
    environment: config.environment,
    vpcId: config.vpcId,
    env: {
      account: config.account,
      region: config.region,
    }
  })

  new FieldClimateStage(app, "FieldClimate", {
    environment: config.environment,
    vpcId: config.vpcId,
    env: {
      account: config.account,
      region: config.region,
    },
  });
}

app.synth();
