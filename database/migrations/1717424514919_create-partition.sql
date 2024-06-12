-- Up Migration

-- Create the partition table
SELECT partman.create_parent(
    'partman.device_data'::text
    , 'ts'::text
    , 'native'::text
    , 'daily'::text
    , p_premake := 1::int
    , p_template_table := 'partman.device_data_template'::text
);


-- Down Migration
