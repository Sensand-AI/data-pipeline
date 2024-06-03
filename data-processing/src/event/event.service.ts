import { Injectable, Logger } from '@nestjs/common';
import { EventBridgeEvent } from '../types/eventbridge';
import Ajv from 'ajv';
import NNNCoSchema from '../schema/nnnco.schema.json';

const ajv = new Ajv({ allErrors: true });

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

  constructor() {}

  /**
   * Processes an event from AWS EventBridge
   * @param event
   */
  public async process(event: EventBridgeEvent) {
    if (
      event.source === 'NNNCo' &&
      event['detail-type'] === 'data-processing.NNNCO.readyToProcess'
    ) {
      this.validateEventNNNCo(event);
      // TODO: Write to DB
    } else {
      // Based on event bus rules, we should never get here
      throw new Error(
        `source: ${event.source} and detail-type: ${event['detail-type']} not supported`,
      );
    }
  }

  private validateEventNNNCo(event: EventBridgeEvent) {
    const validate = ajv.compile(NNNCoSchema);
    const valid = validate(event.detail);

    if (valid) {
      this.logger.log({
        message: 'Valid event',
        payload: event.detail,
      });
    } else {
      this.logger.error({
        message: 'Invalid event',
        payload: event.detail,
        errors: validate.errors,
      });
    }
  }
}
