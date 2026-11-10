CREATE TABLE warehouse ( 
    warehouse_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, 
    name VARCHAR NOT NULL, 
    location VARCHAR NOT NULL 
); 

CREATE TABLE device_type (
    device_type_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR NOT NULL UNIQUE
);

CREATE TABLE manufacturer (
    manufacturer_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR NOT NULL UNIQUE
);

CREATE TABLE item (
    item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR NOT NULL,
    barcode VARCHAR,
    price NUMERIC,
    serial_number VARCHAR,
    unit VARCHAR,
    manufacturer_id BIGINT REFERENCES manufacturer(manufacturer_id),
    device_type_id BIGINT REFERENCES device_type(device_type_id),
    description VARCHAR,
    CONSTRAINT unique_device_identity
            UNIQUE (serial_number, manufacturer_id, device_type_id),
    CONSTRAINT serial_number_requires_details CHECK (
        serial_number IS NULL OR
        (manufacturer_id IS NOT NULL AND device_type_id IS NOT NULL)
    )
);

-- A physical storage position inside a warehouse. Exists independently of
-- items so a warehouse layout can be set up before anything is stored.
CREATE TABLE storage_location (
    location_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    warehouse_id BIGINT NOT NULL REFERENCES warehouse(warehouse_id),
    shelf_row VARCHAR NOT NULL,
    shelf_bay VARCHAR NOT NULL,
    shelf_location VARCHAR NOT NULL,
    CONSTRAINT unique_storage_location
            UNIQUE (warehouse_id, shelf_row, shelf_bay, shelf_location)
);

-- Links an item to a storage location with the quantity stored there.
CREATE TABLE item_location (
    item_id BIGINT NOT NULL REFERENCES item(item_id),
    location_id BIGINT NOT NULL REFERENCES storage_location(location_id),
    quantity NUMERIC,
    PRIMARY KEY (item_id, location_id)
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
