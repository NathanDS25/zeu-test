export const ORDER_STAGES = [
  'PLACED',
  'CONFIRMED',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED'
];

export const STAGE_CONFIG = {
  PLACED: {
    label: 'Order Placed',
    description: 'We have received your order details',
    icon: 'Package',
    time: '20 mins ago'
  },
  CONFIRMED: {
    label: 'Store Accepted',
    description: 'ZEU Express Hub assigned a packer',
    icon: 'CheckCircle2',
    time: '18 mins ago'
  },
  PACKED: {
    label: 'Packed & Sealed',
    description: 'Items packed in tamper-proof bag',
    icon: 'ShoppingBag',
    time: '12 mins ago'
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for Delivery',
    description: 'Ramesh is on his way on EV scooter',
    icon: 'Truck',
    time: '5 mins ago'
  },
  DELIVERED: {
    label: 'Delivered',
    description: 'Handed over at your doorstep',
    icon: 'CheckCircle2',
    time: 'Just now'
  }
};

export const MOCK_INITIAL_ORDERS = {
  'ord_1001': {
    id: 'ord_1001',
    status: 'OUT_FOR_DELIVERY',
    createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    eta: '10–12 mins',
    deliveryAddress: 'Flat 402, Sunrise Heights, Koramangala 4th Block',
    storeName: 'ZEU Express Hub - Koramangala',
    items: [
      { name: 'Fresh Alphonso Mangoes', qty: 1, weight: '1 kg', price: 499 },
      { name: 'Organic Whole Milk', qty: 2, weight: '1 L', price: 130 },
      { name: 'Artisanal Sourdough Bread', qty: 1, weight: '400g', price: 95 }
    ],
    totalAmount: 724,
    paymentMethod: 'UPI • Paid',
    rider: {
      name: 'Ramesh Kumar',
      phone: '+91 98765 43210',
      rating: 4.9,
      tripsCount: 1420,
      vehicle: 'TVS iQube EV • KA 01 EV 8892'
    },
    location: {
      lat: 12.9352,
      lng: 77.6245,
      updatedAt: new Date().toISOString()
    }
  }
};
