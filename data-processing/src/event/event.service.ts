import { Injectable, Logger } from '@nestjs/common';
import { EventBridgeEvent } from '../types/eventbridge';
import { EventDetailType } from '../types/events';

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

  constructor() {}

  /**
   * Processes an event from AWS EventBridge
   * @param event
   */
  public async process(event: EventBridgeEvent) {
    this.logger.debug(`Handling event ${event['detail-type']}`);
    this.logger.log(`Event: ${JSON.stringify(event)}`);
  }
}
