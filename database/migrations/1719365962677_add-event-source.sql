-- Up Migration
alter table partman.device_data
  add column source text,
  add column type text,
  add column name text;
update partman.device_data set source = 'NNNCo', type = 'risingHf', name = 'SensandTech-RHF01';
-- Down Migration