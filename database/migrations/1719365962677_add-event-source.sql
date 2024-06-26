-- Up Migration
alter table partman.device_data add column source text after device_id;
update partman.device_data set source = 'NNNCo';
-- Down Migration