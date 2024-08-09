/*
{
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
        "propertyId": {"type": "string", "format": "uuid"},
        "workspaceId": {"type": "string", "format": "uuid"},
        "boundaryId": {"type": "string", "format": "uuid"}
    },
    "required": ["propertyId"]
}
*/

SELECT json_build_object(
    'type', 'FeatureCollection',
    'features', json_agg(ST_AsGeoJSON(geometry)::json)
    )::json AS "geoJson"
FROM postgis.feature
WHERE workspace_id = %(workspaceId)s
  AND property_id = %(propertyId)s
  AND boundary_id = %(boundaryId)s;
