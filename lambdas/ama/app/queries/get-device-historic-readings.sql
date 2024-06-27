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
        "aggregate": {
            "type": "string",
            "enum": ["second", "minute", "day", "week", "hour", "month", "year"]
        },
        "propertyId": {"type": "string", "format": "uuid"},
        "deviceId": {"type": "string"},
        "dateFrom": {"type": "string", "format": "date"},
        "dateTo": {"type": "string", "format": "date"}
    },
    "required": ["readingPaths", "propertyId", "deviceId", "dateFrom", "dateTo"]
}
*/

WITH jsonpaths AS (
    SELECT unnest(%(readingPaths)s) AS jsonpath
)
SELECT 
    aggregated.delta_beginning AS ts,
    jsonb_object_agg(jsonpath, avg_value) AS values
FROM (
    SELECT 
        DATE_TRUNC('hour', ts) AS delta_beginning,
        jp.jsonpath,
        AVG(jp.v::float) AS avg_value
    FROM
        partman.device_data dd,
        LATERAL (
            SELECT jsonpath, jsonb_path_query(dd.reading, jsonpaths.jsonpath::jsonpath) as v
            FROM jsonpaths
        ) jp
    WHERE
        ts >= %(dateFrom)s
        AND ts <= %(dateTo)s
        AND device_id = %(deviceId)s
        AND property_id = %(propertyId)s
    GROUP BY
        delta_beginning, jp.jsonpath
) AS aggregated
GROUP BY
    delta_beginning
ORDER BY
    delta_beginning;