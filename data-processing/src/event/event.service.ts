import { Injectable, Logger } from '@nestjs/common';
import { EventBridgeEvent } from '../types/eventbridge';

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

  constructor() {}

  /**
   * Processes an event from AWS EventBridge
   * @param event
   */
  public async process(event: EventBridgeEvent) {
    this.logger.log(`Event: ${JSON.stringify(event)}`);
  }
}
