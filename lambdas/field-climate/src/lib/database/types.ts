export interface PipelineDatabase {
  ['partman.device_data']: DeviceDataTable;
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

export interface LandManagementDatabase {
  ['public.device']: DeviceTable;
  ['public.property']: Property;
}

export interface DeviceTable {
  id: string;
  created_time: Date;
  updated_time: Date;
  status: string;
  device_id: string;
  device_name: string;
  device_type: string;
  provider: 'NNNCO' | 'FIELD_CLIMATE'
  notified_time: Date;
  connection_configuration?: unknown
  display_configuration?: unknown
  property_id: string;
  property: string;
}

export interface Property {
  id: string;
  created_time: Date;
  updated_time: Date;
  status: string;
  type: 'PROJECT | FARM';
  name: string;
  description: string;
  address: string;
  location: number;
  workspace_id: string;
}

export const Database = {
  LAND_MANAGEMENT: 'LAND_MANAGEMENT',
  PIPELINE: 'PIPELINE',
} as const;
