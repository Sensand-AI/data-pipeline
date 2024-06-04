-- Up Migration

-- Create the partition table
SELECT create_parent(
    p_parent_table => 'partman.device_data'::text
    , p_control => 'ts'::text
    , p_interval => 'daily'::text
    , p_type => 'native'::text
    , p_premake => 1::int
    , p_template_table => 'partman.device_data_template'::text
);

-- Down Migration
