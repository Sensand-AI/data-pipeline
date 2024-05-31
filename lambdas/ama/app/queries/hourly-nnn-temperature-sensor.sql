SELECT
    DATE_TRUNC('hour', ts) as hour_beginning, 
    AVG((reading->'readingList'->1->'value')::float) as avg_temperature_value,
    AVG((reading->'readingList'->2->'value')::float) as avg_humidity_value
FROM
    partman.device_data
WHERE
    ts >= %s
    AND ts <= %s
GROUP BY
    DATE_TRUNC('hour', ts)
ORDER BY
    DATE_TRUNC('hour', ts);