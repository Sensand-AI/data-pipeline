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
import { SecretsManager } from 'aws-sdk';
import { format, fromZonedTime} from 'date-fns-tz';

const ajv = new Ajv({ allErrors: true });

const TOORADIN_STATION_ID = '0020AFDF';
const stationIds = [TOORADIN_STATION_ID];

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

const environment = process.env.ENVIRONMENT as
  | 'staging'
  | 'production'
  | 'development';
const ENV_CONFIG = {
  development: {
    [TOORADIN_STATION_ID]: {
      workspaceId: '01904d21-2b10-760c-8d28-7ca9541e514f',
      propertyId: '019051ed-01a9-7c78-9c77-e720d763418f',
    },
  },
  staging: {
    [TOORADIN_STATION_ID]: {
      workspaceId: '018d0aad-cb52-78ec-82e0-8c955c781ea4',
      propertyId: '018d9a67-e583-7dc6-af3d-9bdb398b0f0b',
    },
  },
  production: {
    [TOORADIN_STATION_ID]: {
      workspaceId: "018ff0e4-3f67-70ec-b3a9-05590d85f9e4",
      propertyId: "018ff130-3d9c-7956-a366-0b3f86f09dfa",
    },
  },
};

const CONFIG = ENV_CONFIG[environment];
if (!CONFIG) {
  throw new Error(`Environment ${environment} not supported`);
}

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

  constructor(
    @Inject('pipelineKysely') 
    private pipelineK: pipelineK,
    @Inject('landManagementKysely') 
    private landManagementK: landManagementK
  ) {}

  /**
   * Processes an event from AWS EventBridge
   * @param event
   */
  public async process(event: EventBridgeEvent) {
    // Recieve event
    if (event.source === 'aws.events') {
      let PUBLIC_KEY;
      let PRIVATE_KEY;

      // Get devices
      const devices = await this.landManagementK.selectFrom('public.device').selectAll().where('provider', '=', 'FIELD_CLIMATE').execute();
      console.log(devices);

      const record = await this.pipelineK.selectFrom('partman.device_data').selectAll().executeTakeFirst();
      console.log(record);

      // Loop through devices
      // Decrypt API keys
      // Create and authenticate request with the API keys
      // Request data
      // Persist data

      if (environment !== 'development') {
        const secretsManager = new SecretsManager();

        const publicSecretArn = process.env.FIELD_CLIMATE_PUBLIC_KEY_ARN;
        if (!publicSecretArn) {
          throw new Error('Secret ARN not provided in environment variables');
        }
        const publicSecret = await secretsManager
          .getSecretValue({ SecretId: publicSecretArn })
          .promise();
        PUBLIC_KEY = publicSecret.SecretString;

        const privateSecretArn = process.env.FIELD_CLIMATE_PRIVATE_KEY_ARN;
        if (!privateSecretArn) {
          throw new Error('Secret ARN not provided in environment variables');
        }

        const privateSecret = await secretsManager
          .getSecretValue({ SecretId: privateSecretArn })
          .promise();
        PRIVATE_KEY = privateSecret.SecretString;
      } else {
        PUBLIC_KEY = process.env.FIELD_CLIMATE_PUBLIC_KEY;
        PRIVATE_KEY = process.env.FIELD_CLIMATE_PRIVATE_KEY;
      }

      for (const station in stationIds) {
        const STATION_ID = stationIds[station];

        const { workspaceId, propertyId } = CONFIG[STATION_ID] || {};
        if (!workspaceId || !propertyId) {
          throw new Error(
            `WorkspaceId or PropertyId not found for deviceId: ${STATION_ID}`,
          );
        }

        // Get latest record from DB
        // const latestRecord = await this.getLastRecord(STATION_ID);

        const date = new Date().toUTCString();

        const method = 'GET';
        const path = `/station/${STATION_ID}`;

        // const signature = this.generateHMACSignature(
        //   method,
        //   path,
        //   date,
        //   PUBLIC_KEY,
        //   PRIVATE_KEY,
        // );

        // const requestOptions = this.createRequestOptions(
        //   method,
        //   path,
        //   date,
        //   signature,
        //   PUBLIC_KEY,
        // );

        // const stationData: StationData = await this.retrieveStationData(
        //   requestOptions,
        //   STATION_ID,
        // );
        // this.validateStationDataPayload(stationData);


        // if (!stationData) continue;

        // let currentTs = undefined;
        // let previousTs = undefined;
        // if (latestRecord) {
        //   const currentUTC = fromZonedTime(new Date(stationData.dates.last_communication), stationData.position.timezoneCode);
        //   currentTs = new Date(
        //     currentUTC,
        //   ).getTime();
        //   previousTs = new Date(latestRecord.ts).getTime();
        // }

        // if (
        //   latestRecord === undefined ||
        //   (latestRecord && currentTs !== previousTs)
        // ) {
        //   // Get sensor data
        //   const method = 'POST';
        //   const path = `/data/${STATION_ID}/raw/last/1`;
        //   const signature = this.generateHMACSignature(
        //     method,
        //     path,
        //     date,
        //     PUBLIC_KEY,
        //     PRIVATE_KEY,
        //   );

        //   const requestOptions = this.createRequestOptions(
        //     method,
        //     path,
        //     date,
        //     signature,
        //     PUBLIC_KEY,
        //   );

        //   const sensordata: SensorData = await this.retrieveStationData(
        //     requestOptions,
        //     STATION_ID,
        //   );
        //   this.validateSensorDataPayload(sensordata);

        //   const formattedSensorData = this.formatSensorData(sensordata);

        //   stationData.sensorData = formattedSensorData;
        
        //   // Store timestamp as UTC
        //   const ts = fromZonedTime(new Date(stationData.dates.last_communication), stationData.position.timezoneCode);
        //   const formattedDate = format(ts, 'yyyy-MM-dd HH:mm:ss');
          
        //   await this.pipelineK
        //     .insertInto('partman.device_data')
        //     .values({
        //       workspace_id: workspaceId as string,
        //       property_id: propertyId as string,
        //       device_id: TOORADIN_STATION_ID,
        //       ts: new Date(formattedDate),
        //       reading: JSON.stringify(stationData),
        //       source: 'FieldClimate',
        //       name: stationData.info.device_name,
        //       type: stationData.info.device_name,
        //     })
        //     .returningAll()
        //     .execute();
        // }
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
          message: 'Unable to retrieve station data',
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
