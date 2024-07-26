interface DeviceInfo {
  device_id: number;
  device_name: string;
  uid: string;
  firmware: string;
  hardware: string;
  programmed: string;
  apn_table: number;
  description: string;
}

interface Dates {
  min_date: string;
  max_date: string;
  created_at: string;
  last_communication: string;
}

interface FrostMonitoring {
  enabled: boolean;
  interval: number;
  sensor_channel: number;
  sensor_code: number;
  threshold: number;
}

interface Config {
  scheduler: number;
  timezone_offset: number;
  precision_reduction: number;
  measuring_interval: number;
  logging_interval: number;
  activity_mode: number;
  fixed_transfer_interval: number;
  x_min_transfer_interval: number;
  rain_monitor: number;
  water_level_monitor: number;
  frost_monitoring: FrostMonitoring;
  schedulerOld: string;
}

interface Geo {
  coordinates: [number, number];
}

interface Position {
  geo: Geo;
  altitude: number;
  timezoneCode: string;
}

interface RainData {
  vals: number[];
  sum: number;
  time_start: number;
}

interface Meta {
  airTemp: number;
  rh: number;
  solarRadiation: number;
  rain_last: number;
  rain1h: number;
  windSpeed: number;
  battery: number;
  solarPanel: number;
  lw: number;
  time: number;
  rain7d: RainData;
  rain2d: RainData;
  rain48h: RainData;
  rain24h: RainData;
  rainCurrentDay: RainData;
}

interface Modem {
  brand: string;
  type: string;
  fwversion: string;
  sn: string;
}

interface Networking {
  type: string;
  mcc: string;
  mnc: string;
  mcc_sim: string;
  mnc_sim: string;
  country: string;
  apn: string;
  usernme: string;
  password: string;
  simid: string;
  rssi_pct: string;
  imei: string;
  modem: Modem;
  provider: string;
  provider_sim: string;
  username: string;
  roaming: boolean;
  meid: string;
}

interface Warnings {
  sms_numbers: any[];
  sensors: any[];
}

interface Licenses {
  AnimalProduction: boolean;
  Forecast: boolean;
  models: any[];
}

export interface StationData {
  rights: string;
  info: DeviceInfo;
  note: string;
  dates: Dates;
  config: Config;
  position: Position;
  meta: Meta;
  networking: Networking;
  warnings: Warnings;
  licenses: Licenses;
  sensorData?: FormattedSensorData;
}

interface DataItem {
  name: string;
  name_original?: string;
  type: string;
  decimals?: number;
  unit: string | boolean;
  ch?: number;
  code?: number;
  group?: number;
  serial?: string | number;
  mac?: string;
  registered?: string;
  vals?: Record<string, any>;
  aggr?: string[];
  values: {
    avg?: number[];
    max?: number[];
    min?: number[];
    last?: number[];
    sum?: number[];
    time?: number[];
    result?: (number | null)[];
  };
  last_communicated_time?: string;
}

export interface SensorData {
  level: number;
  time: number;
  pid: number;
  hostname: string;
  context: string;
  dates: string[];
  data: DataItem[];
}

export interface FormattedSensorData {
  [key: string]: DataItem
}