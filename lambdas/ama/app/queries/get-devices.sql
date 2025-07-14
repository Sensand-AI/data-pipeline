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

SELECT DISTINCT
    device_id, 
    reading->>'deviceName' as name, 
    reading->>'deviceType' as type, 
    reading->'network'->>'source' as source, 
    max(ts) as last_updated
FROM
    partman.device_data
WHERE
    property_id = %(propertyId)s
GROUP BY
    device_id, reading->>'deviceName', reading->>'deviceType', reading->'network'->>'source';