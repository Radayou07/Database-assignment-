import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { CustomerPayment, Customer, Order } from '../../types';
import { Table } from '../ui/Table';
import { Modal } from '../ui/Modal';
import { FormField, Input, Button, Select } from '../ui/FormField';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const METHODS = ['cash', 'card', 'bank_transfer', 'online'];
const STATUSES = ['pending', 'completed', 'failed', 'refunded'];

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  completed: 'bg-green-500/10 text-green-400 border-green-500/30',
  failed: 'bg-red-500/10 text-red-400 border-red-500/30',
  refunded: 'bg-gray-500/10 text-gray-400 border-gray-500/30',
};

type FormState = Omit<CustomerPayment, 'id' | 'created_at' | 'customers' | 'orders'>;

const empty = (): FormState => ({
  customer_id: '', order_id: '', amount: 0, payment_method: 'cash', status: 'pending',
  payment_date: new Date().toISOString().slice(0, 10),
});

export const CustomerPaymentPage: React.FC = () => {
  const [data, setData] = useState<CustomerPayment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Pick<Order, 'id' | 'total_amount' | 'customer_id' | 'order_date'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerPayment | null>(null);
  const [form, setForm] = useState<FormState>(empty());
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    const [payRes, custRes, ordRes] = await Promise.all([
      supabase.from('customer_payments').select('*, customers(name), orders(id, total_amount)').order('created_at', { ascending: false }),
      supabase.from('customers').select('*').order('name'),
      supabase.from('orders').select('id, total_amount, customer_id, order_date').order('order_date', { ascending: false }),
    ]);
    if (payRes.error) toast.error(payRes.error.message);
    else setData(payRes.data || []);
    setCustomers(custRes.data || []);
    setOrders(ordRes.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(empty()); setModalOpen(true); };
  const openEdit = (item: CustomerPayment) => {
    setEditing(item);
    setForm({ customer_id: item.customer_id, order_id: item.order_id, amount: item.amount, payment_method: item.payment_method, status: item.status, payment_date: item.payment_date });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.customer_id) return toast.error('Customer is required');
    setSaving(true);
    if (editing) {
      const { error } = await supabase.from('customer_payments').update(form).eq('id', editing.id);
      if (error) toast.error(error.message);
      else { toast.success('Payment updated'); setModalOpen(false); fetch(); }
    } else {
      const { error } = await supabase.from('customer_payments').insert(form);
      if (error) toast.error(error.message);
      else { toast.success('Payment recorded'); setModalOpen(false); fetch(); }
    }
    setSaving(false);
  };

  const remove = async (item: CustomerPayment) => {
    if (!confirm('Delete this payment record?')) return;
    const { error } = await supabase.from('customer_payments').delete().eq('id', item.id);
    if (error) toast.error(error.message);
    else { toast.success('Deleted'); fetch(); }
  };

  const filteredOrders = form.customer_id ? orders.filter(o => o.customer_id === form.customer_id) : orders;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Customer Payments</h1>
          <p className="text-gray-400 text-sm mt-1">Track payments received from customers</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Record Payment</Button>
      </div>

      <Table
        loading={loading}
        data={data}
        onEdit={openEdit}
        onDelete={remove}
        emptyMessage="No customer payments yet."
        columns={[
          { key: 'customer', label: 'Customer', render: p => (p.customers as unknown as {name: string})?.name || '—' },
          { key: 'order_id', label: 'Order', render: p => p.order_id ? <span className="font-mono text-xs text-gray-400">{p.order_id.slice(0, 8)}…</span> : '—' },
          { key: 'amount', label: 'Amount', render: p => `$${Number(p.amount).toFixed(2)}` },
          { key: 'payment_method', label: 'Method', render: p => (
            <span className="px-2 py-0.5 text-xs rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 capitalize">{p.payment_method.replace('_', ' ')}</span>
          )},
          { key: 'status', label: 'Status', render: p => (
            <span className={`px-2 py-0.5 text-xs rounded-full border ${STATUS_COLORS[p.status] || ''}`}>{p.status}</span>
          )},
          { key: 'payment_date', label: 'Date' },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Payment' : 'Record Customer Payment'}>
        <div className="space-y-4">
          <FormField label="Customer" required>
            <Select value={form.customer_id} onChange={e => setForm(f => ({ ...f, customer_id: e.target.value, order_id: '' }))}>
              <option value="">Select customer…</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </FormField>
          <FormField label="Order (optional)">
            <Select value={form.order_id} onChange={e => setForm(f => ({ ...f, order_id: e.target.value }))}>
              <option value="">No order linked</option>
              {filteredOrders.map(o => <option key={o.id} value={o.id}>{o.id.slice(0, 8)}… — ${Number(o.total_amount).toFixed(2)} ({o.order_date})</option>)}
            </Select>
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Amount ($)">
              <Input type="number" min={0} step={0.01} value={form.amount} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
            </FormField>
            <FormField label="Payment Date">
              <Input type="date" value={form.payment_date} onChange={e => setForm(f => ({ ...f, payment_date: e.target.value }))} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Method">
              <Select value={form.payment_method} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value as FormState['payment_method'] }))}>
                {METHODS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
              </Select>
            </FormField>
            <FormField label="Status">
              <Select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as FormState['status'] }))}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </Select>
            </FormField>
          </div>
          <div className="flex gap-3 pt-2">
            <Button onClick={save} loading={saving} className="flex-1">{editing ? 'Save Changes' : 'Record'}</Button>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
