-- Setup schema
CREATE TABLE device_data(
  workspace_id uuid NOT NULL,
  property_id uuid NOT NULL,
  device_id text NOT NULL,
  ts timestamp(6) NOT NULL DEFAULT now(),
  value jsonb NOT NULL
);

-- Setup Partman
CREATE SCHEMA partman;

CREATE EXTENSION pg_partman SCHEMA partman;

-- CREATE ROLE partman_user WITH LOGIN;
-- GRANT ALL ON SCHEMA partman TO partman_user;
-- GRANT ALL ON ALL TABLES IN SCHEMA partman TO partman_user;
-- GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA partman TO partman_user;
-- GRANT EXECUTE ON ALL PROCEDURES IN SCHEMA partman TO partman_user;
-- GRANT ALL ON SCHEMA my_partition_schema TO partman_user;
-- GRANT TEMPORARY ON DATABASE mydb TO partman_user;
