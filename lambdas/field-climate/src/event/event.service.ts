import { Inject, Injectable, Logger } from "@nestjs/common";
import { EventBridgeEvent } from "../types/eventbridge";
import NNNCoSchema from "../schema/nnnco.schema.json";

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

//   constructor(@Inject("kysely") private k: K) {}

  /**
   * Processes an event from AWS EventBridge
   * @param event
   */
  public async process(event: EventBridgeEvent) {
    console.log(event)
    // if (
    //   event.source === "NNNCo" &&
    //   event["detail-type"] === "data-processing.NNNCO.readyToProcess"
    // ) {
    //   this.validateEventNNNCo(event);
    //   const { workspaceId, propertyId } = CONFIG[event.detail.deviceId] || {};
    //   if (!workspaceId || !propertyId) {
    //     throw new Error(`WorkspaceId or PropertyId not found for deviceId: ${event.detail.deviceId}`);
    //   }

    //   await this.k
    //     .insertInto("partman.device_data")
    //     .values({
    //       workspace_id: workspaceId as string,
    //       property_id: propertyId as string,
    //       device_id: event.detail.deviceId,
    //       ts: new Date(event.detail.ts),
    //       reading: JSON.stringify(event.detail),
    //       source: event.source,
    //       name: event.detail.deviceName,
    //       type: event.detail.deviceType,
    //     })
    //     .returningAll()
    //     .execute();
    // } else {
    //   // Based on event bus rules, we should never get here
    //   throw new Error(
    //     `source: ${event.source} and detail-type: ${event["detail-type"]} not supported`,
    //   );
    // }
  }

//   private validateEventNNNCo(event: EventBridgeEvent) {
//     const validate = ajv.compile(NNNCoSchema);
//     const valid = validate(event.detail);

//     if (valid) {
//       this.logger.log({
//         message: "Valid event",
//         payload: event.detail,
//       });
//     } else {
//       this.logger.error({
//         message: "Invalid event",
//         payload: event.detail,
//         errors: validate.errors,
//       });
//       throw new Error("Invalid event");
//     }
//   }
}
