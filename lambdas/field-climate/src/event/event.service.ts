import { Inject, Injectable, Logger } from "@nestjs/common";
import { EventBridgeEvent } from "../types/eventbridge";
import NNNCoSchema from "../schema/nnnco.schema.json";
import { K } from "../lib/database/db";
import axios from 'axios';
import { createHmac, sign } from "crypto";
import stations from "../data/stations.json";

const STATION_ID = '0020AFDF';
const PUBLIC_KEY = process.env.FIELD_CLIMATE_PUBLIC_KEY;
const PRIVATE_KEY = process.env.FIELD_CLIMATE_PRIVATE_KEY;
const FIELD_CLIMATE_BASE_URL = process.env.FIELD_CLIMATE_BASE_URL;

interface RequestOptions {
  method: string;
  url: string;
  headers: {
    Accept: string;
    Authorization: string;
    'Request-Date': string;
  }
}

export class EventService {
  private readonly logger = new Logger(EventService.name);

  constructor(@Inject("kysely") private k: K) {}

  /**
   * Processes an event from AWS EventBridge
   * @param event
   */
  public async process(event: EventBridgeEvent) {
    if (
      event.source === "aws.events" 
    ) {
      // Loop through all stations
      // Retrieve lasts stations last record from DB
      // Retrieve latest station data from field climate
      // Persist into DB -> record structure 

      const latestRecord = await this.getLastRecord(STATION_ID);
      console.log(latestRecord);

      const date = new Date().toUTCString();

      const method = 'GET';
      const path = `/station/${STATION_ID}`;
    
      const signature = this.generateHMACSignature(method, path, date, PUBLIC_KEY);

      const requestOptions = this.createRequestOptions(method, path, date, signature);

      const stationData = await this.retrieveStationData(requestOptions);
      console.log(stationData);
    
    } else {
      // Based on event bus rules, we should never get here
      throw new Error(
        `source: ${event.source} and detail-type: ${event["detail-type"]} not supported`,
      );
    }
  }

  private generateHMACSignature(method: string, path: string, timestamp: string, publicKey: string) {
    const hashString = method + path + timestamp + publicKey;
    return createHmac('sha256', PRIVATE_KEY).update(hashString).digest('hex');
  }

  private createRequestOptions(method: string, path: string, date: string, signature: string) {
    return {
        method,
        url: FIELD_CLIMATE_BASE_URL + path,
        headers: {
            Accept: "application/json",
            Authorization: `hmac ${PUBLIC_KEY}:${signature}`,
            'Request-Date': date
        },
    }
  }

  private async retrieveStationData(requestOptions: RequestOptions ) {
    await axios.request(requestOptions).then(async (res) => {
        this.logger.log(res.data)
        return res.data;
    });
  }

  private async getLastRecord(stationId: string) {
    return await this.k.selectFrom('partman.device_data').selectAll().where('device_id', '=', stationId).orderBy('ts desc').executeTakeFirst();
  }
}
