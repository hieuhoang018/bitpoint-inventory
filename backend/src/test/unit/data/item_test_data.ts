export const itemsData = [
    {
        id: '1',
        name: 'Dell Latitude 5540',
        barcode: '5901234567890',
        price: '1199.00',
        serialNumber: 'DL-5540-001',
        unit: 'pcs',
        image_paths: ['/images/dell-latitude-5540.jpg'],
        nicknames: ['Laptop', 'Dell Laptop'],
        locations: [
            {
                warehouseId: 1,
                shelfRow: 'A',
                shelfBay: 1,
                shelfLocation: 1,
                quantity: '3'
            },
            {
                warehouseId: 2,
                shelfRow: 'B',
                shelfBay: 2,
                shelfLocation: 1,
                quantity: '2'
            }
        ]
    },
    {
        id: '2',
        name: 'Logitech MX Master 3S',
        barcode: '5901234567891',
        price: '89.90',
        serialNumber: 'LM3S-001',
        unit: 'pcs',
        image_paths: ['/images/logitech-mx-master-3s.jpg'],
        nicknames: ['MX Master', 'Mouse'],
        locations: [
            {
                warehouseId: 1,
                shelfRow: 'A',
                shelfBay: 2,
                shelfLocation: 1,
                quantity: '15'
            }
        ]
    },
    {
        id: '3',
        name: 'Cat6 Ethernet Cable',
        barcode: '5901234567892',
        price: '8.50',
        serialNumber: null,
        unit: 'meters',
        image_paths: ['/images/cat6-cable.jpg'],
        nicknames: ['Network Cable', 'LAN Cable'],
        locations: [
            {
                warehouseId: 1,
                shelfRow: 'C',
                shelfBay: 1,
                shelfLocation: 2,
                quantity: '250.5'
            }
        ]
    },
    {
        id: '4',
        name: 'Samsung 990 PRO 2TB',
        barcode: '5901234567893',
        price: '179.90',
        serialNumber: 'SSD-990PRO-001',
        unit: 'pcs',
        image_paths: ['/images/samsung-990-pro.jpg'],
        nicknames: ['NVMe', 'SSD'],
        locations: [
            {
                warehouseId: 2,
                shelfRow: 'A',
                shelfBay: 3,
                shelfLocation: 1,
                quantity: '8'
            }
        ]
    }
];