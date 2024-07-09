-- Up Migration

CREATE SCHEMA IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis SCHEMA postgis;


-- Down Migration

DROP SCHEMA IF EXISTS postgis CASCADE;
