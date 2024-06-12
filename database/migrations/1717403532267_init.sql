-- Up Migration
CREATE SCHEMA partman;

CREATE EXTENSION pg_partman SCHEMA partman;

-- Create device data parent table
CREATE TABLE partman.device_data(
  workspace_id uuid NOT NULL,
  property_id uuid NOT NULL,
  device_id text NOT NULL,
  ts timestamp(6) NOT NULL DEFAULT now(),
  reading jsonb NOT NULL
)
PARTITION BY RANGE (ts);

CREATE INDEX ON partman.device_data(ts);
CREATE INDEX ON partman.device_data USING btree (workspace_id, property_id, device_id, ts DESC);
CREATE INDEX ON partman.device_data USING btree (workspace_id, property_id, ts DESC);
CREATE INDEX ON partman.device_data USING btree (workspace_id, ts DESC);

-- Create device data template table
CREATE TABLE partman.device_data_template (LIKE partman.device_data);

-- Down Migration
