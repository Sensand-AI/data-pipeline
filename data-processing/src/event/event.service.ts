import { Inject, Injectable, Logger } from "@nestjs/common";
import Ajv from "ajv";
import { K } from "src/lib/database/db";
import { EventBridgeEvent } from "../types/eventbridge";
import NNNCoSchema from "../schema/nnnco.schema.json";

const ajv = new Ajv({ allErrors: true });
const workspaceId = "5ccdb372-dda1-4a8b-a68b-65eee397d00d";
const propertyId = "ec7b6f40-dbf9-42af-9a76-eef36931e1b5";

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
      this.validateEventNNNCo(event);
      await this.k
        .insertInto("partman.device_data")
        .values({
          workspace_id: workspaceId,
          property_id: propertyId,
          device_id: event.detail.deviceId,
          ts: new Date(event.detail.ts),
          reading: JSON.stringify(event.detail),
          source: event.source,
          name: event.detail.deviceName,
          type: event.detail.deviceType,
        })
        .returningAll()
        .execute();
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
