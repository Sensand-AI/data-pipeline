export interface Database {
  ["partman.device_data"]: DeviceDataTable;
}

export interface DeviceDataTable {
  workspace_id: string;
  property_id: string;
  device_id: string;
  ts: Date;
  reading: unknown;
  source: string;
  name: string;
  type: string;
}
