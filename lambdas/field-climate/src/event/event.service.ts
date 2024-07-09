import { Inject, Injectable, Logger } from "@nestjs/common";
import { EventBridgeEvent } from "../types/eventbridge";
import NNNCoSchema from "../schema/nnnco.schema.json";
// import { K } from "../lib/database/db";
import axios from 'axios';
import { createHmac, sign } from "crypto";

const STATION_ID = '0020AFDF';
const PUBLIC_KEY = process.env.FIELD_CLIMATE_PUBLIC_KEY;
const PRIVATE_KEY = process.env.FIELD_CLIMATE_PRIVATE_KEY;
@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

//   constructor(@Inject("kysely") private k: K) {}

  /**
   * Processes an event from AWS EventBridge
   * @param event
   */
  public async process(event: EventBridgeEvent) {
    if (
      event.source === "aws.events" 
    ) {
      const date = new Date().toUTCString();
    
      const hashString = 'GET' + `/station/${STATION_ID}` + date + PUBLIC_KEY;

      const signature = createHmac('sha256', PRIVATE_KEY).update(hashString).digest('hex');

      const options = {
          method: 'GET',
          url: `https://api.fieldclimate.com/v2/station/${STATION_ID}`,
          headers: {
              Accept: "application/json",
              Authorization: `hmac ${PUBLIC_KEY}:${signature}`,
              'Request-Date': date
          },
        };

      await axios.request(options).then(async (res) => {
          this.logger.log(res.data)
          this.logger.log(res.data.position)
      });
    
    } else {
      // Based on event bus rules, we should never get here
      throw new Error(
        `source: ${event.source} and detail-type: ${event["detail-type"]} not supported`,
      );
    }
  }
}
