-- Up Migration
CREATE EXTENSION pg_cron;

UPDATE partman.part_config 
SET infinite_time_partitions = true,
    retention_keep_table=true 
WHERE parent_table = 'partman.device_data';
SELECT cron.schedule('@daily', $$CALL partman.run_maintenance_proc()$$);

-- Down Migration
