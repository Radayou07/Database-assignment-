import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      warehouses: {
        Row: {
          id: string;
          name: string;
          location: string;
          capacity: number;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['warehouses']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['warehouses']['Insert']>;
      };
      products: {
        Row: {
          id: string;
          name: string;
          sku: string;
          description: string;
          category: string;
          unit_price: number;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['products']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
      };
      inventory: {
        Row: {
          id: string;
          product_id: string;
          warehouse_id: string;
          quantity: number;
          min_stock_level: number;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['inventory']['Row'], 'id' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['inventory']['Insert']>;
      };
      suppliers: {
        Row: {
          id: string;
          name: string;
          email: string;
          phone: string;
          address: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['suppliers']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['suppliers']['Insert']>;
      };
      customers: {
        Row: {
          id: string;
          name: string;
          email: string;
          phone: string;
          address: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['customers']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['customers']['Insert']>;
      };
      employees: {
        Row: {
          id: string;
          name: string;
          email: string;
          role: string;
          department: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['employees']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['employees']['Insert']>;
      };
      orders: {
        Row: {
          id: string;
          customer_id: string;
          employee_id: string;
          status: string;
          total_amount: number;
          order_date: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['orders']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['orders']['Insert']>;
      };
      order_details: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
        };
        Insert: Omit<Database['public']['Tables']['order_details']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['order_details']['Insert']>;
      };
      customer_payments: {
        Row: {
          id: string;
          customer_id: string;
          order_id: string;
          amount: number;
          payment_method: string;
          status: string;
          payment_date: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['customer_payments']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['customer_payments']['Insert']>;
      };
      purchases: {
        Row: {
          id: string;
          supplier_id: string;
          employee_id: string;
          status: string;
          total_amount: number;
          purchase_date: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['purchases']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['purchases']['Insert']>;
      };
      purchase_details: {
        Row: {
          id: string;
          purchase_id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
        };
        Insert: Omit<Database['public']['Tables']['purchase_details']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['purchase_details']['Insert']>;
      };
      supplier_payments: {
        Row: {
          id: string;
          supplier_id: string;
          purchase_id: string;
          amount: number;
          payment_method: string;
          status: string;
          payment_date: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['supplier_payments']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['supplier_payments']['Insert']>;
      };
    };
  };
};
