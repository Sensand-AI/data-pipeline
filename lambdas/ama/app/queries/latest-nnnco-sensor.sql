/*
{
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
        "propertyId": {"type": "string", "format": "uuid"},
        "deviceId": {"type": "string"}
    },
    "required": ["propertyId", "deviceId"]
}
*/

SELECT
    ts,
    reading->'readingList'->1->'value' as latest_temperature_value,
    reading->'readingList'->2->'value' as latest_humidity_value
FROM
    partman.device_data
WHERE
    device_id = %(deviceId)s
    AND property_id = %(propertyId)s
ORDER BY
    ts DESC
LIMIT 1;