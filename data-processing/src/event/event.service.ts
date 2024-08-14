import { Inject, Injectable, Logger } from "@nestjs/common";
import Ajv from "ajv";
import { K } from "src/lib/database/db";
import { EventBridgeEvent } from "../types/eventbridge";
import NNNCoSchema from "../schema/nnnco.schema.json";

const ajv = new Ajv({ allErrors: true });

const environment = process.env.ENVIRONMENT as "development" | "staging" | "production";
const ENV_CONFIG = {
  // Replace dev values with your local workspace and property
  development: [
    {
      deviceId: "A81758FFFE059875",
      workspaceId: "01904d21-2b10-760c-8d28-7ca9541e514f",
      propertyId: "019051ed-01a9-7c78-9c77-e720d763418f",
    },
  ],
  staging: [
     {
      deviceId: "A81758FFFE059875",
      workspaceId: "018d0aad-cb52-78ec-82e0-8c955c781ea4",
      propertyId: "018d9a67-e583-7dc6-af3d-9bdb398b0f0b",
    },
  ],
  production: [
     {
      deviceId: "A81758FFFE059875",
      workspaceId: "018ff0e4-3f67-70ec-b3a9-05590d85f9e4",
      propertyId: "018ff130-3d9c-7956-a366-0b3f86f09dfa",
    },
     {
      deviceId: "A81758FFFE059875",
      workspaceId: "018ff0e4-3f67-70ec-b3a9-05590d85f9e4",
      propertyId: "01914eca-c0b9-7319-a691-9f3a8fe928dc",
    },
  ],
};



const CONFIG = ENV_CONFIG[environment];
if (!CONFIG) {
  throw new Error(`Environment ${environment} not supported`);
}

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

  constructor(@Inject("kysely") private k: K) {}

  /**
   * Processes an event from AWS EventBridge
   * @param event
   */
  public async process(event: EventBridgeEvent) {
    if (
      event.source === "NNNCo" &&
      event["detail-type"] === "data-processing.NNNCO.readyToProcess"
    ) {
      for (const property of CONFIG) {
        this.validateEventNNNCo(event);
        const { workspaceId, propertyId, deviceId } = property || {};
        
        if (deviceId !== event.detail.deviceId) {
          throw new Error(
            `Not the correct device id: ${event.detail.deviceId}`,
          );
        }

        if (!workspaceId || !propertyId) {
          throw new Error(
            `WorkspaceId or PropertyId not found for deviceId: ${event.detail.deviceId}`,
          );
        }
  
        await this.k
          .insertInto("partman.device_data")
          .values({
            workspace_id: workspaceId as string,
            property_id: propertyId as string,
            device_id: event.detail.deviceId,
            ts: new Date(event.detail.ts),
            reading: JSON.stringify(event.detail),
            source: event.source,
            name: event.detail.deviceName,
            type: event.detail.deviceType,
          })
          .returningAll()
          .execute();

      }
    } else {
      // Based on event bus rules, we should never get here
      throw new Error(
        `source: ${event.source} and detail-type: ${event["detail-type"]} not supported`,
      );
    }
  }

  private validateEventNNNCo(event: EventBridgeEvent) {
    const validate = ajv.compile(NNNCoSchema);
    const valid = validate(event.detail);

    if (valid) {
      this.logger.log({
        message: "Valid event",
        payload: event.detail,
      });
    } else {
      this.logger.error({
        message: "Invalid event",
        payload: event.detail,
        errors: validate.errors,
      });
      throw new Error("Invalid event");
    }
  }
}
