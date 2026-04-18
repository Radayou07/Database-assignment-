import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { Order, Customer, Employee, Product } from '../../types';
import { Table } from '../ui/Table';
import { Modal } from '../ui/Modal';
import { FormField, Input, Button, Select } from '../ui/FormField';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface LineItem { product_id: string; quantity: number; unit_price: number; }

const STATUS_OPTS = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  processing: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  shipped: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  delivered: 'bg-green-500/10 text-green-400 border-green-500/30',
  cancelled: 'bg-red-500/10 text-red-400 border-red-500/30',
};

export const OrderPage: React.FC = () => {
  const [data, setData] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Order | null>(null);
  const [form, setForm] = useState({ customer_id: '', employee_id: '', status: 'pending', order_date: new Date().toISOString().slice(0, 10) });
  const [lines, setLines] = useState<LineItem[]>([{ product_id: '', quantity: 1, unit_price: 0 }]);
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    const [ordRes, custRes, empRes, prodRes] = await Promise.all([
      supabase.from('orders').select('*, customers(name), employees(name)').order('created_at', { ascending: false }),
      supabase.from('customers').select('*').order('name'),
      supabase.from('employees').select('*').order('name'),
      supabase.from('products').select('*').order('name'),
    ]);
    if (ordRes.error) toast.error(ordRes.error.message);
    else setData(ordRes.data || []);
    setCustomers(custRes.data || []);
    setEmployees(empRes.data || []);
    setProducts(prodRes.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => {
    setEditing(null);
    setForm({ customer_id: '', employee_id: '', status: 'pending', order_date: new Date().toISOString().slice(0, 10) });
    setLines([{ product_id: '', quantity: 1, unit_price: 0 }]);
    setModalOpen(true);
  };

  const openEdit = (item: Order) => {
    setEditing(item);
    setForm({ customer_id: item.customer_id, employee_id: item.employee_id, status: item.status, order_date: item.order_date });
    setLines([{ product_id: '', quantity: 1, unit_price: 0 }]);
    setModalOpen(true);
  };

  const updateLine = (idx: number, field: keyof LineItem, value: string | number) => {
    setLines(prev => prev.map((l, i) => {
      if (i !== idx) return l;
      const updated = { ...l, [field]: value };
      if (field === 'product_id') {
        const prod = products.find(p => p.id === value);
        if (prod) updated.unit_price = prod.unit_price;
      }
      return updated;
    }));
  };

  const total = lines.reduce((s, l) => s + l.quantity * l.unit_price, 0);

  const save = async () => {
    if (!form.customer_id || !form.employee_id) return toast.error('Customer and Employee are required');
    if (lines.some(l => !l.product_id)) return toast.error('All line items must have a product');
    setSaving(true);

    if (editing) {
      const { error } = await supabase.from('orders').update({ ...form, total_amount: total }).eq('id', editing.id);
      if (error) { toast.error(error.message); setSaving(false); return; }
      toast.success('Order updated');
    } else {
      const { data: newOrder, error } = await supabase.from('orders').insert({ ...form, total_amount: total }).select().single();
      if (error || !newOrder) { toast.error(error?.message || 'Failed'); setSaving(false); return; }
      const details = lines.map(l => ({ order_id: newOrder.id, ...l }));
      const { error: detErr } = await supabase.from('order_details').insert(details);
      if (detErr) toast.error(detErr.message);
      else toast.success('Order created');
    }

    setSaving(false);
    setModalOpen(false);
    fetch();
  };

  const remove = async (item: Order) => {
    if (!confirm('Delete this order?')) return;
    const { error } = await supabase.from('orders').delete().eq('id', item.id);
    if (error) toast.error(error.message);
    else { toast.success('Deleted'); fetch(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Orders</h1>
          <p className="text-gray-400 text-sm mt-1">Manage customer orders</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> New Order</Button>
      </div>

      <Table
        loading={loading}
        data={data}
        onEdit={openEdit}
        onDelete={remove}
        emptyMessage="No orders yet."
        columns={[
          { key: 'id', label: 'Order ID', render: o => <span className="font-mono text-xs text-gray-400">{o.id.slice(0, 8)}…</span> },
          { key: 'customer', label: 'Customer', render: o => (o.customers as unknown as {name: string})?.name || '—' },
          { key: 'employee', label: 'Handled By', render: o => (o.employees as unknown as {name: string})?.name || '—' },
          { key: 'status', label: 'Status', render: o => (
            <span className={`px-2 py-0.5 text-xs rounded-full border ${STATUS_COLORS[o.status] || ''}`}>{o.status}</span>
          )},
          { key: 'total_amount', label: 'Total', render: o => `$${Number(o.total_amount).toFixed(2)}` },
          { key: 'order_date', label: 'Date' },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Order' : 'New Order'} size="lg">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Customer" required>
              <Select value={form.customer_id} onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))}>
                <option value="">Select customer…</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </FormField>
            <FormField label="Employee" required>
              <Select value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}>
                <option value="">Select employee…</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </Select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Status">
              <Select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {STATUS_OPTS.map(s => <option key={s} value={s}>{s}</option>)}
              </Select>
            </FormField>
            <FormField label="Order Date">
              <Input type="date" value={form.order_date} onChange={e => setForm(f => ({ ...f, order_date: e.target.value }))} />
            </FormField>
          </div>

          {!editing && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-gray-300">Line Items</p>
                <button
                  onClick={() => setLines(l => [...l, { product_id: '', quantity: 1, unit_price: 0 }])}
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                >
                  <Plus size={12} /> Add Item
                </button>
              </div>
              <div className="space-y-2">
                {lines.map((line, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-5">
                      <Select value={line.product_id} onChange={e => updateLine(idx, 'product_id', e.target.value)}>
                        <option value="">Product…</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </Select>
                    </div>
                    <div className="col-span-3">
                      <Input type="number" min={1} value={line.quantity} onChange={e => updateLine(idx, 'quantity', Number(e.target.value))} placeholder="Qty" />
                    </div>
                    <div className="col-span-3">
                      <Input type="number" min={0} step={0.01} value={line.unit_price} onChange={e => updateLine(idx, 'unit_price', Number(e.target.value))} placeholder="Price" />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      {lines.length > 1 && (
                        <button onClick={() => setLines(l => l.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-300">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex justify-end">
                <p className="text-sm font-semibold text-white">Total: <span className="text-indigo-400">${total.toFixed(2)}</span></p>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button onClick={save} loading={saving} className="flex-1">{editing ? 'Save Changes' : 'Create Order'}</Button>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
