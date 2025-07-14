/*
{
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
        "propertyId": {"type": "string", "format": "uuid"}
    },
    "required": ["propertyId"]
}
*/

WITH device_details AS (
    SELECT 
        device_id,
        reading->>'deviceName' as name,
        reading->>'deviceType' as type,
        reading->'network'->>'source' as source,
        ts
    FROM partman.device_data
    WHERE property_id = %(propertyId)s
)
SELECT DISTINCT
    device_id,
    name,
    type,
    source,
    max(ts) as last_updated
FROM device_details
GROUP BY device_id, name, type, source;
