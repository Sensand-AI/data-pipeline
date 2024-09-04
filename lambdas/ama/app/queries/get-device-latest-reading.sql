/*
{
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
        "readingPaths": {
            "type": "array",
            "items": {
                "type": "string"
            }
        },
        "propertyId": {"type": "string", "format": "uuid"},
        "deviceId": {"type": "string"}
    },
    "required": ["readingPaths", "propertyId", "deviceId"]
}
*/

WITH jsonpaths AS (
    SELECT unnest(%(readingPaths)s) AS jsonpath
)
,
latest_reading AS (
    SELECT reading, ts
    FROM partman.device_data
    WHERE
        device_id = %(deviceId)s
        AND property_id = %(propertyId)s
    ORDER BY ts DESC
    LIMIT 1
)
SELECT 
    lr.ts AS ts,
    jsonb_object_agg(
      jp.jsonpath, 
      jsonb_path_query_first(lr.reading, jp.jsonpath::jsonpath)
    ) AS values
FROM 
    latest_reading lr,
    LATERAL (
        SELECT jsonpath
        FROM jsonpaths
    ) jp
GROUP BY
    lr.ts;

