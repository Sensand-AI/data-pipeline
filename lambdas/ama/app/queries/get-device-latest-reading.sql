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
SELECT 
    expanded.ts AS ts,
    jsonb_object_agg(jsonpath, value) AS values
FROM (
    SELECT 
        ts,
        jp.jsonpath,
        jsonb_path_query(dd.reading, jp.jsonpath::jsonpath) AS value
    FROM
        partman.device_data dd,
        LATERAL (
            SELECT jsonpath
            FROM jsonpaths
        ) jp
    WHERE
        device_id = %(deviceId)s
        AND property_id = %(propertyId)s
    ORDER BY
        ts DESC
) AS expanded
GROUP BY
    ts
ORDER BY
	ts DESC
LIMIT 1;

