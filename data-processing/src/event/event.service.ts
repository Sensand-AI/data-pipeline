import { Inject, Injectable, Logger } from "@nestjs/common";
import Ajv from "ajv";
import { EventBridgeEvent } from "../types/eventbridge";
import NNNCoSchema from "../schema/nnnco.schema.json";
import { PipelineK } from '../lib/database/pipeline-db';
import { LandManagementK } from '../lib/database/land-management-db';

const ajv = new Ajv({ allErrors: true });

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

  constructor(    
    @Inject('pipelineKysely') 
    private pipelineK: PipelineK,
    @Inject('landManagementKysely') 
    private landManagementK: LandManagementK,
  ) {}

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

      // Get device
      const devices = await this.landManagementK
        .selectFrom('public.device')
        .innerJoin('public.property', (j) =>
          j
            .onRef('public.property.id', '=', 'public.device.property_id')
            .on('public.property.status', '=', 'ENABLED'),
        )
        .select([
          'public.device.id',
          'public.device.device_id',
          'public.device.connection_configuration',
          'public.device.property_id',
          'public.property.workspace_id',
        ])
        .where('public.device.device_id', '=', event.detail.deviceId)
        .distinctOn('public.device.property_id')
        .execute();

      if (!devices) {
        throw new Error(
          `Could not find device: ${event.detail.deviceId}`,
        );
      }

      for (const device of devices) {

        await this.pipelineK
          .insertInto("partman.device_data")
          .values({
            workspace_id: device.workspace_id as string,
            property_id: device.property_id as string,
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
