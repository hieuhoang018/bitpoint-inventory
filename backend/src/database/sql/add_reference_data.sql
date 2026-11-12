BEGIN;
CREATE TABLE IF NOT EXISTS manufacturer (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR NOT NULL CHECK (name = btrim(name) AND length(name) > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS manufacturer_name_unique ON manufacturer (lower(name));
CREATE TABLE IF NOT EXISTS device_type (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR NOT NULL CHECK (name = btrim(name) AND length(name) > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS device_type_name_unique ON device_type (lower(name));
-- Match JavaScript trim() for legacy names without altering existing item text.
CREATE OR REPLACE FUNCTION pg_temp.trim_reference_name(value text) RETURNS text
LANGUAGE SQL IMMUTABLE AS $$
 SELECT btrim(value, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF');
$$;
-- Preserve existing item text; populate selectable names without changing item identity.
INSERT INTO manufacturer (name)
SELECT DISTINCT ON (lower(pg_temp.trim_reference_name(manufacturer))) pg_temp.trim_reference_name(manufacturer)
FROM item WHERE manufacturer IS NOT NULL AND pg_temp.trim_reference_name(manufacturer) <> ''
ORDER BY lower(pg_temp.trim_reference_name(manufacturer)), pg_temp.trim_reference_name(manufacturer)
ON CONFLICT DO NOTHING;
INSERT INTO device_type (name)
SELECT DISTINCT ON (lower(pg_temp.trim_reference_name(device_type))) pg_temp.trim_reference_name(device_type)
FROM item WHERE device_type IS NOT NULL AND pg_temp.trim_reference_name(device_type) <> ''
ORDER BY lower(pg_temp.trim_reference_name(device_type)), pg_temp.trim_reference_name(device_type)
ON CONFLICT DO NOTHING;
COMMIT;
