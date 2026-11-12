CREATE TABLE warehouse ( 
    warehouse_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, 
    name VARCHAR NOT NULL, 
    location VARCHAR NOT NULL 
); 

CREATE TABLE item (
    item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR NOT NULL,
    barcode VARCHAR,
    price NUMERIC,
    serial_number VARCHAR,
    unit VARCHAR,
    manufacturer VARCHAR,
    device_type VARCHAR,
    description VARCHAR,
    CONSTRAINT unique_device_identity
            UNIQUE (serial_number, manufacturer, device_type),
    CONSTRAINT serial_number_requires_details CHECK (
        serial_number IS NULL OR
        (manufacturer IS NOT NULL AND device_type IS NOT NULL)
    )
);

CREATE TABLE item_location ( 
    item_id BIGINT NOT NULL REFERENCES item(item_id), 
    warehouse_id BIGINT NOT NULL REFERENCES warehouse(warehouse_id), 
    shelf_row VARCHAR NOT NULL, 
    shelf_bay VARCHAR NOT NULL, 
    shelf_location VARCHAR NOT NULL, 
    quantity NUMERIC, 
    PRIMARY KEY (item_id, warehouse_id, shelf_row, shelf_bay, shelf_location) 
);

CREATE TABLE item_nickname ( 
    item_id BIGINT NOT NULL REFERENCES item(item_id), 
    nickname VARCHAR NOT NULL, 
    PRIMARY KEY (item_id, nickname) 
);

CREATE TABLE item_image (
    item_id BIGINT NOT NULL REFERENCES item(item_id),
    image_path VARCHAR NOT NULL,
    PRIMARY KEY (item_id, image_path)
);

CREATE TABLE manufacturer (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR NOT NULL CHECK (name = btrim(name) AND length(name) > 0)
);
CREATE UNIQUE INDEX manufacturer_name_unique ON manufacturer (lower(name));
CREATE TABLE device_type (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR NOT NULL CHECK (name = btrim(name) AND length(name) > 0)
);
CREATE UNIQUE INDEX device_type_name_unique ON device_type (lower(name));
