import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  Package, ShoppingCart, Users, Truck, Warehouse, AlertTriangle,
  TrendingUp, DollarSign, ClipboardList, UserCheck
} from 'lucide-react';

interface Stats {
  products: number;
  warehouses: number;
  customers: number;
  suppliers: number;
  employees: number;
  orders: number;
  purchases: number;
  lowStock: number;
  totalRevenue: number;
  totalExpenses: number;
}

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  sub?: string;
}> = ({ icon, label, value, color, sub }) => (
  <div className={`bg-gray-900 border ${color} rounded-2xl p-5 flex flex-col gap-3`}>
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-400 font-medium">{label}</span>
      <div className="p-2 rounded-xl bg-gray-800">{icon}</div>
    </div>
    <div>
      <p className="text-2xl font-bold text-white">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
    </div>
  </div>
);

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats>({
    products: 0, warehouses: 0, customers: 0, suppliers: 0, employees: 0,
    orders: 0, purchases: 0, lowStock: 0, totalRevenue: 0, totalExpenses: 0
  });
  const [loading, setLoading] = useState(true);
  const [recentOrders, setRecentOrders] = useState<Array<{
    id: string; status: string; total_amount: number; order_date: string; customers?: { name: string };
  }>>([]);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const [
          { count: products },
          { count: warehouses },
          { count: customers },
          { count: suppliers },
          { count: employees },
          { count: orders },
          { count: purchases },
          { data: inventoryData },
          { data: ordersData },
          { data: purchasesData },
          { data: recentOrdersData },
        ] = await Promise.all([
          supabase.from('products').select('*', { count: 'exact', head: true }),
          supabase.from('warehouses').select('*', { count: 'exact', head: true }),
          supabase.from('customers').select('*', { count: 'exact', head: true }),
          supabase.from('suppliers').select('*', { count: 'exact', head: true }),
          supabase.from('employees').select('*', { count: 'exact', head: true }),
          supabase.from('orders').select('*', { count: 'exact', head: true }),
          supabase.from('purchases').select('*', { count: 'exact', head: true }),
          supabase.from('inventory').select('quantity, min_stock_level'),
          supabase.from('orders').select('total_amount'),
          supabase.from('purchases').select('total_amount'),
          supabase.from('orders')
            .select('id, status, total_amount, order_date, customers(name)')
            .order('created_at', { ascending: false })
            .limit(5),
        ]);

        const lowStock = (inventoryData || []).filter(
          (i: { quantity: number; min_stock_level: number }) => i.quantity <= i.min_stock_level
        ).length;

        const totalRevenue = (ordersData || []).reduce(
          (s: number, o: { total_amount: number }) => s + Number(o.total_amount), 0
        );
        const totalExpenses = (purchasesData || []).reduce(
          (s: number, p: { total_amount: number }) => s + Number(p.total_amount), 0
        );

        setStats({
          products: products || 0,
          warehouses: warehouses || 0,
          customers: customers || 0,
          suppliers: suppliers || 0,
          employees: employees || 0,
          orders: orders || 0,
          purchases: purchases || 0,
          lowStock,
          totalRevenue,
          totalExpenses,
        });

        setRecentOrders(
          (recentOrdersData || []).map((o: Record<string, unknown>) => ({
            ...o,
            customers: Array.isArray(o.customers) ? o.customers[0] : o.customers,
          })) as typeof recentOrders
        );
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    };
    fetchStats();
  }, []);

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
    processing: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    shipped: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    delivered: 'bg-green-500/10 text-green-400 border-green-500/30',
    cancelled: 'bg-red-500/10 text-red-400 border-red-500/30',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 text-sm mt-1">Overview of your inventory operations</p>
      </div>

      {/* Revenue Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          icon={<TrendingUp size={18} className="text-green-400" />}
          label="Total Revenue"
          value={`$${stats.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          color="border-green-500/30"
          sub="From all orders"
        />
        <StatCard
          icon={<DollarSign size={18} className="text-orange-400" />}
          label="Total Expenses"
          value={`$${stats.totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          color="border-orange-500/30"
          sub="From all purchases"
        />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        <StatCard icon={<Package size={18} className="text-indigo-400" />} label="Products" value={stats.products} color="border-indigo-500/20" />
        <StatCard icon={<Warehouse size={18} className="text-cyan-400" />} label="Warehouses" value={stats.warehouses} color="border-cyan-500/20" />
        <StatCard icon={<Users size={18} className="text-pink-400" />} label="Customers" value={stats.customers} color="border-pink-500/20" />
        <StatCard icon={<Truck size={18} className="text-yellow-400" />} label="Suppliers" value={stats.suppliers} color="border-yellow-500/20" />
        <StatCard icon={<UserCheck size={18} className="text-purple-400" />} label="Employees" value={stats.employees} color="border-purple-500/20" />
        <StatCard icon={<ShoppingCart size={18} className="text-blue-400" />} label="Orders" value={stats.orders} color="border-blue-500/20" />
        <StatCard icon={<ClipboardList size={18} className="text-emerald-400" />} label="Purchases" value={stats.purchases} color="border-emerald-500/20" />
        <StatCard icon={<AlertTriangle size={18} className="text-red-400" />} label="Low Stock" value={stats.lowStock} color="border-red-500/30" sub="Items below min level" />
      </div>

      {/* Recent Orders */}
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-5">
        <h2 className="text-base font-semibold text-white mb-4">Recent Orders</h2>
        {recentOrders.length === 0 ? (
          <p className="text-gray-500 text-sm py-6 text-center">No orders yet</p>
        ) : (
          <div className="space-y-2">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-3 bg-gray-800/50 rounded-xl border border-gray-700/50"
              >
                <div>
                  <p className="text-sm font-medium text-white">
                    {order.customers?.name || 'Unknown Customer'}
                  </p>
                  <p className="text-xs text-gray-500">{order.order_date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2 py-0.5 text-xs font-medium rounded-full border ${statusColors[order.status] || 'bg-gray-500/10 text-gray-400 border-gray-500/30'}`}
                  >
                    {order.status}
                  </span>
                  <span className="text-sm font-semibold text-white">
                    ${Number(order.total_amount).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
