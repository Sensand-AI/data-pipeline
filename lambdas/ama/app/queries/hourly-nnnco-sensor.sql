/*
{
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
        "propertyId": {"type": "string", "format": "uuid"},
        "deviceId": {"type": "string"},
        "dateFrom": {"type": "string", "format": "date"},
        "dateTo": {"type": "string", "format": "date"}
    },
    "required": ["propertyId", "deviceId", "dateFrom", "dateTo"]
}
*/

SELECT
    DATE_TRUNC('hour', ts) as hour_beginning, 
    AVG((reading->'readingList'->1->'value')::float) as avg_temperature_value,
    AVG((reading->'readingList'->2->'value')::float) as avg_humidity_value
FROM
    partman.device_data
WHERE
    ts >= %(dateFrom)s
    AND ts <= %(dateTo)s
    AND device_id = %(deviceId)s
    AND property_id = %(propertyId)s
GROUP BY
    DATE_TRUNC('hour', ts)
ORDER BY
    DATE_TRUNC('hour', ts);
