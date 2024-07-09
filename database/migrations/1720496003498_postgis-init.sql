-- Up Migration

CREATE SCHEMA postgis;
CREATE EXTENSION postgis SCHEMA postgis;


-- Down Migration

DROP SCHEMA postgis CASCADE;
