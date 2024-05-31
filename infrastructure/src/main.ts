import App from "@sensand/infrastructure/lib/app";
import getConfig from "@sensand/infrastructure/lib/utils/getConfig";
import { DataProcessingStage } from "./stages/DataProcessingStage";
import { IngestionStage } from "./stages/IngestionStage";
import { StorageStage } from "./stages/StorageStage";
import { ScriptRunningStage } from "./stages/ScriptRunningStage";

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
    // vpcId: config.vpcId,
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

  new ScriptRunningStage(app, "ScriptRunning", {
    environment: config.environment,
    // vpcId: config.vpcId,
    env: {
      account: config.account,
      region: config.region,
    },
  });
}

app.synth();
