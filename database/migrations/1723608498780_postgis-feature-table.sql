-- Up Migration
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA postgis;

DROP TABLE IF EXISTS postgis.feature;

CREATE TABLE postgis.feature(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL,
    property_id UUID NOT NULL,
    geospatial_dataset_id UUID NOT NULL,
    metadata JSONB,
    geometry geometry(Geometry, 3857)
);
CREATE INDEX idx_postgis_feature_id ON postgis.feature(id);

-- Down Migration
