-- This is test data to populate a test database.

INSERT INTO warehouse (name, location)
VALUES
('IT Main Storage', 'Helsinki'),
('IT Equipment Room', 'Espoo');

INSERT INTO device_type (name)
VALUES
('Computer'),
('Mouse'),
('Hard drive');

INSERT INTO manufacturer (name)
VALUES
('Dell'),
('Logitech'),
('Belden'),
('Samsung');

INSERT INTO item (
    name,
    barcode,
    price,
    serial_number,
    unit,
    manufacturer_id,
    device_type_id,
    description
)
VALUES
(
    'Dell Latitude 5540',
    '5901234567890',
    1199.00,
    'DL-5540-001',
    'pcs',
    1,
    1,
    NULL
),
(
    'Logitech MX Master 3S',
    '5901234567891',
    89.90,
    'LM3S-001',
    'pcs',
    2,
    2,
    'Computer mouse'
),
(
    'Cat6 Ethernet Cable',
    '5901234567892',
    8.50,
    NULL,
    'meters',
    3,
    NULL,
    NULL
),
(
    'Samsung 990 PRO 2TB',
    '5901234567893',
    179.90,
    'SSD-990PRO-001',
    'pcs',
    4,
    3,
    '2TB hard drive'
);

INSERT INTO item_image (item_id, image_path)
VALUES
(1, 'NOTREALIMAGE-dell-latitude-5540.jpg'),
(2, 'NOTREALIMAGE-logitech-mx-master-3s.jpg'),
(3, 'NOTREALIMAGE-cat6-cable.jpg'),
(4, 'NOTREALIMAGE-samsung-990-pro.jpg');

INSERT INTO item_location (
    item_id,
    warehouse_id,
    shelf_row,
    shelf_bay,
    shelf_location,
    quantity
)
VALUES
(1, 1, 'A', 1, 1, 3),
(1, 2, 'B', 2, 1, 2),
(2, 1, 'A', 2, 1, 15),
(3, 1, 'C', 1, 2, 250.5),
(4, 2, 'A', 3, 1, 8);

INSERT INTO item_nickname (item_id, nickname)
VALUES
(1, 'Laptop'),
(1, 'Dell Laptop'),
(2, 'MX Master'),
(2, 'Mouse'),
(3, 'Network Cable'),
(3, 'LAN Cable'),
(4, 'NVMe'),
(4, 'SSD');
