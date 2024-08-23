import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventBridgeEvent } from '../types/eventbridge';
import StationDataSchema from '../schema/station-data.schema.json';
import SensorDataSchema from '../schema/sensor-data.schema.json';
import { pipelineK } from '../lib/database/pipeline-db';
import { landManagementK } from '../lib/database/land-management-db';
import axios from 'axios';
import { createHmac } from 'crypto';
import { StationData, SensorData, FormattedSensorData } from './types';
import Ajv from 'ajv';
import { format, fromZonedTime} from 'date-fns-tz';
import { AwsCryptoService } from '../lib/services/aws-crypto.service';
import { z } from "zod";

const ajv = new Ajv({ allErrors: true });

const FIELD_CLIMATE_BASE_URL = 'https://api.fieldclimate.com/v2';

interface RequestOptions {
  method: string;
  url: string;
  headers: {
    Accept: string;
    Authorization: string;
    'Request-Date': string;
  };
}

const zFieldClimateConnectionConfiguration = z.object({
  privateApiKey: z.string(),
  publicApiKey: z.string(),
});
type FieldClimateConnectionConfiguration = z.infer<typeof zFieldClimateConnectionConfiguration>;

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

  constructor(
    @Inject('pipelineKysely') 
    private pipelineK: pipelineK,
    @Inject('landManagementKysely') 
    private landManagementK: landManagementK,
    private awsCryptoService: AwsCryptoService,
  ) {}

  /**
   * Processes an event from AWS EventBridge
   * @param event
   */
  public async process(event: EventBridgeEvent) {
    // Recieve event
    if (event.source === 'aws.events') {
     

      // Get devices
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
        .where('public.device.provider', '=', 'FIELD_CLIMATE')
        .distinctOn(['public.device.created_time', 'public.device.device_id'])
        .orderBy('public.device.created_time', 'desc')
        .execute();
        

      if (!devices) {
        throw new Error('No devices found');
      }

      // Loop through devices
      // Decrypt API keys
      // Create and authenticate request with the API keys
      // Request data
      // Persist data

      for (const device of devices) {
        this.logger.log('DEVICE', device.device_id);
        const connectionConfiguration: FieldClimateConnectionConfiguration = device.connection_configuration;
        if (
          !connectionConfiguration ||
          !zFieldClimateConnectionConfiguration.parse(connectionConfiguration)
        ) {
          this.logger.error('Invalid connection configuration');
          continue;
        }
        this.logger.log('DEVICE', connectionConfiguration);
        const PUBLIC_KEY = await this.awsCryptoService.decrypt(connectionConfiguration.publicApiKey);
        this.logger.log(PUBLIC_KEY)
        const PRIVATE_KEY = await this.awsCryptoService.decrypt(connectionConfiguration.privateApiKey);
        this.logger.log(PRIVATE_KEY)
      
        // Get latest record from DB
        const latestRecord = await this.getLastRecord(device.device_id);

        const date = new Date().toUTCString();

        const method = 'GET';
        const path = `/station/${device.device_id}`;

         const signature = this.generateHMACSignature(
          method,
          path,
          date,
          PUBLIC_KEY,
          PRIVATE_KEY,
        );

        const requestOptions = this.createRequestOptions(
          method,
          path,
          date,
          signature,
          PUBLIC_KEY,
        );

        const stationData: StationData = await this.retrieveStationData(
          requestOptions,
          device.device_id,
        );
        this.validateStationDataPayload(stationData);


        if (!stationData) continue;

        let currentTs = undefined;
        let previousTs = undefined;
        if (latestRecord) {
          const currentUTC = fromZonedTime(new Date(stationData.dates.last_communication), stationData.position.timezoneCode);
          currentTs = new Date(
            currentUTC,
          ).getTime();
          previousTs = new Date(latestRecord.ts).getTime();
        }

        if (
          latestRecord === undefined ||
          (latestRecord && currentTs !== previousTs)
        ) {
          // Get sensor data
          const method = 'POST';
          const path = `/data/${device.device_id}/raw/last/1`;
          const signature = this.generateHMACSignature(
            method,
            path,
            date,
            PUBLIC_KEY,
            PRIVATE_KEY,
          );

          const requestOptions = this.createRequestOptions(
            method,
            path,
            date,
            signature,
            PUBLIC_KEY,
          );

          const sensordata: SensorData = await this.retrieveStationData(
            requestOptions,
            device.id,
          );
          
          if (!sensordata) continue;

          this.validateSensorDataPayload(sensordata);

          const formattedSensorData = this.formatSensorData(sensordata);

          stationData.sensorData = formattedSensorData;
        
          // Store timestamp as UTC
          const ts = fromZonedTime(new Date(stationData.dates.last_communication), stationData.position.timezoneCode);
          const formattedDate = format(ts, 'yyyy-MM-dd HH:mm:ss');
          
          await this.pipelineK
            .insertInto('partman.device_data')
            .values({
              workspace_id: device.workspace_id as string,
              property_id: device.property_id as string,
              device_id: device.device_id,
              ts: new Date(formattedDate),
              reading: JSON.stringify(stationData),
              source: 'FieldClimate',
              name: stationData.info.device_name,
              type: stationData.info.device_name,
            })
            .returningAll()
            .execute();
        }
      }

    } else {
      // Based on event bus rules, we should never get here
      throw new Error(
        `source: ${event.source} and detail-type: ${event['detail-type']} not supported`,
      );
    }
  }

  private generateHMACSignature(
    method: string,
    path: string,
    timestamp: string,
    publicKey: string,
    privateKey: string,
  ) {
    const hashString = method + path + timestamp + publicKey;
    return createHmac('sha256', privateKey).update(hashString).digest('hex');
  }

  private createRequestOptions(
    method: string,
    path: string,
    date: string,
    signature: string,
    publicKey: string,
  ) {
    return {
      method,
      url: FIELD_CLIMATE_BASE_URL + path,
      headers: {
        Accept: 'application/json',
        Authorization: `hmac ${publicKey}:${signature}`,
        'Request-Date': date,
      },
    };
  }

  private async retrieveStationData(
    requestOptions: RequestOptions,
    stationId: string,
  ) {
    return await axios
      .request(requestOptions)
      .then(async (res) => {
        if (res.data) {
          const data = res.data as StationData;
          return data;
        }
      })
      .catch((error) => {
        this.logger.error({
          message: 'Unable to retrieve sensor data',
          stationId,
          error,
        });
        return null;
      });
  }

  private async getLastRecord(stationId: string) {
    return await this.pipelineK
      .selectFrom('partman.device_data')
      .selectAll()
      .where('device_id', '=', stationId)
      .orderBy('ts desc')
      .executeTakeFirst();
  }

  private validateStationDataPayload(data: StationData) {
    const validate = ajv.compile(StationDataSchema);
    const valid = validate(data);

    if (valid) {
      this.logger.log({
        message: 'Valid event',
        payload: data,
      });
    } else {
      this.logger.error({
        message: 'Invalid event',
        payload: data,
        errors: validate.errors,
      });
      throw new Error('Invalid event');
    }
  }

  private validateSensorDataPayload(data: SensorData) {
    const validate = ajv.compile(SensorDataSchema);
    const valid = validate(data);

    if (valid) {
      this.logger.log({
        message: 'Valid event',
        payload: data,
      });
    } else {
      this.logger.error({
        message: 'Invalid event',
        payload: data,
        errors: validate.errors,
      });
      throw new Error('Invalid event');
    }
  }

  private formatSensorData(data: SensorData) {
    const transformedData: FormattedSensorData = {};

    data.data.forEach((item, index) => {
      const key = `${item.name.toLowerCase().replace(/ /g, "_")}`;
      item.last_communication = data.dates[0];
      
      transformedData[key] = item;
    });

    return transformedData;
  }
}
