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
    device_id
FROM
    partman.device_data
WHERE
    property_id = %(propertyId)s;