export interface Warehouse {
  id: string;
  name: string;
  location: string;
  capacity: number;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string;
  category: string;
  unit_price: number;
  created_at: string;
}

export interface Inventory {
  id: string;
  product_id: string;
  warehouse_id: string;
  quantity: number;
  min_stock_level: number;
  updated_at: string;
  products?: Product;
  warehouses?: Warehouse;
}

export interface Supplier {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  created_at: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  created_at: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  created_at: string;
}

export interface Order {
  id: string;
  customer_id: string;
  employee_id: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  total_amount: number;
  order_date: string;
  created_at: string;
  customers?: Customer;
  employees?: Employee;
  order_details?: OrderDetail[];
}

export interface OrderDetail {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  products?: Product;
}

export interface CustomerPayment {
  id: string;
  customer_id: string;
  order_id: string;
  amount: number;
  payment_method: 'cash' | 'card' | 'bank_transfer' | 'online';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_date: string;
  created_at: string;
  customers?: Customer;
  orders?: Order;
}

export interface Purchase {
  id: string;
  supplier_id: string;
  employee_id: string;
  status: 'pending' | 'approved' | 'received' | 'cancelled';
  total_amount: number;
  purchase_date: string;
  created_at: string;
  suppliers?: Supplier;
  employees?: Employee;
  purchase_details?: PurchaseDetail[];
}

export interface PurchaseDetail {
  id: string;
  purchase_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  products?: Product;
}

export interface SupplierPayment {
  id: string;
  supplier_id: string;
  purchase_id: string;
  amount: number;
  payment_method: 'cash' | 'card' | 'bank_transfer' | 'online';
  status: 'pending' | 'completed' | 'failed';
  payment_date: string;
  created_at: string;
  suppliers?: Supplier;
  purchases?: Purchase;
}

export type NavSection =
  | 'dashboard'
  | 'warehouses'
  | 'products'
  | 'inventory'
  | 'suppliers'
  | 'customers'
  | 'employees'
  | 'orders'
  | 'customer-payments'
  | 'purchases'
  | 'supplier-payments'
  | 'setup';
