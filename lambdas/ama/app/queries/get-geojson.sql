/*
{
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
        "propertyId": {"type": "string", "format": "uuid"},
        "workspaceId": {"type": "string", "format": "uuid"},
        "geospatialDatasetId": {"type": "string", "format": "uuid"}
    },
    "required": ["propertyId"]
}
*/

SELECT jsonb_build_object(
    'type',       'Feature',
    'id',         id,
    'geometry',   ST_AsGeoJSON(ST_Transform(geometry, 4326))::jsonb,
    'properties', metadata
    ) AS geojson
FROM postgis.feature
WHERE workspace_id = %(workspaceId)s
  AND property_id = %(propertyId)s
  AND geospatial_dataset_id = %(geospatialDatasetId)s
  AND ST_GeometryType(geometry) in ('ST_Polygon', 'ST_MultiPolygon');
