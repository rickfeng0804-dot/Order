export interface MenuItem {
  id: string;
  name: string;
  prices: { label: string; price: number }[]; // e.g. [{ label: 'L', price: 25 }, { label: 'XL', price: 30 }]
}

export interface MenuCategory {
  id: string;
  name: string;
  items: MenuItem[];
}

export interface MenuAddon {
  name: string;
  price: number;
}

export interface MenuOptions {
  sweetness: string[];
  ice: string[];
}

export interface MenuConfig {
  categories: MenuCategory[];
  addons: MenuAddon[];
  options: MenuOptions;
  updatedAt?: string;
  sourceImage?: string; // base64 or URL if stored
}

export interface OrderItem {
  itemId: string;
  name: string;
  category: string;
  priceLabel: string; // e.g. 'L' or 'XL'
  unitPrice: number;
  quantity: number;
  sweetness: string;
  ice: string;
  addons: { name: string; price: number }[];
  itemTotalPrice: number;
  notes?: string;
}

export type OrderStatus = 'pending_checkout' | 'preparing' | 'completed' | 'cancelled';

export interface Order {
  id: string; // e.g. '1001'
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: any; // Firestore Timestamp or ISO string
  paidAt?: any;
  completedAt?: any;
  paymentMethod?: string;
}

export interface SalesStat {
  date: string;
  amount: number;
  ordersCount: number;
}
