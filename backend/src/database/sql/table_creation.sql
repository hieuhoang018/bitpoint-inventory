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

CREATE TABLE item_location ( 
    location_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES item(item_id), 
    warehouse_id BIGINT NOT NULL REFERENCES warehouse(warehouse_id), 
    shelf_row VARCHAR NOT NULL, 
    shelf_bay VARCHAR NOT NULL, 
    shelf_location VARCHAR NOT NULL, 
    quantity NUMERIC,
    CONSTRAINT unique_item_location UNIQUE (item_id, warehouse_id, shelf_row, shelf_bay, shelf_location)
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
