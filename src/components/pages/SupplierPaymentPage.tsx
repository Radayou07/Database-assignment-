import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { SupplierPayment, Supplier, Purchase } from '../../types';
import { Table } from '../ui/Table';
import { Modal } from '../ui/Modal';
import { FormField, Input, Button, Select } from '../ui/FormField';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const METHODS = ['cash', 'card', 'bank_transfer', 'online'];
const STATUSES = ['pending', 'completed', 'failed'];

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  completed: 'bg-green-500/10 text-green-400 border-green-500/30',
  failed: 'bg-red-500/10 text-red-400 border-red-500/30',
};

type FormState = Omit<SupplierPayment, 'id' | 'created_at' | 'suppliers' | 'purchases'>;

const empty = (): FormState => ({
  supplier_id: '', purchase_id: '', amount: 0, payment_method: 'bank_transfer', status: 'pending',
  payment_date: new Date().toISOString().slice(0, 10),
});

export const SupplierPaymentPage: React.FC = () => {
  const [data, setData] = useState<SupplierPayment[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Pick<Purchase, 'id' | 'total_amount' | 'supplier_id' | 'purchase_date'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SupplierPayment | null>(null);
  const [form, setForm] = useState<FormState>(empty());
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    const [payRes, supRes, purRes] = await Promise.all([
      supabase.from('supplier_payments').select('*, suppliers(name), purchases(id, total_amount)').order('created_at', { ascending: false }),
      supabase.from('suppliers').select('*').order('name'),
      supabase.from('purchases').select('id, total_amount, supplier_id, purchase_date').order('purchase_date', { ascending: false }),
    ]);
    if (payRes.error) toast.error(payRes.error.message);
    else setData(payRes.data || []);
    setSuppliers(supRes.data || []);
    setPurchases(purRes.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(empty()); setModalOpen(true); };
  const openEdit = (item: SupplierPayment) => {
    setEditing(item);
    setForm({ supplier_id: item.supplier_id, purchase_id: item.purchase_id, amount: item.amount, payment_method: item.payment_method, status: item.status, payment_date: item.payment_date });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.supplier_id) return toast.error('Supplier is required');
    setSaving(true);
    if (editing) {
      const { error } = await supabase.from('supplier_payments').update(form).eq('id', editing.id);
      if (error) toast.error(error.message);
      else { toast.success('Payment updated'); setModalOpen(false); fetch(); }
    } else {
      const { error } = await supabase.from('supplier_payments').insert(form);
      if (error) toast.error(error.message);
      else { toast.success('Payment recorded'); setModalOpen(false); fetch(); }
    }
    setSaving(false);
  };

  const remove = async (item: SupplierPayment) => {
    if (!confirm('Delete this payment record?')) return;
    const { error } = await supabase.from('supplier_payments').delete().eq('id', item.id);
    if (error) toast.error(error.message);
    else { toast.success('Deleted'); fetch(); }
  };

  const filteredPurchases = form.supplier_id ? purchases.filter(p => p.supplier_id === form.supplier_id) : purchases;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Supplier Payments</h1>
          <p className="text-gray-400 text-sm mt-1">Track payments made to suppliers</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Record Payment</Button>
      </div>

      <Table
        loading={loading}
        data={data}
        onEdit={openEdit}
        onDelete={remove}
        emptyMessage="No supplier payments yet."
        columns={[
          { key: 'supplier', label: 'Supplier', render: p => (p.suppliers as unknown as {name: string})?.name || '—' },
          { key: 'purchase_id', label: 'Purchase', render: p => p.purchase_id ? <span className="font-mono text-xs text-gray-400">{p.purchase_id.slice(0, 8)}…</span> : '—' },
          { key: 'amount', label: 'Amount', render: p => `$${Number(p.amount).toFixed(2)}` },
          { key: 'payment_method', label: 'Method', render: p => (
            <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 capitalize">{p.payment_method.replace('_', ' ')}</span>
          )},
          { key: 'status', label: 'Status', render: p => (
            <span className={`px-2 py-0.5 text-xs rounded-full border ${STATUS_COLORS[p.status] || ''}`}>{p.status}</span>
          )},
          { key: 'payment_date', label: 'Date' },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Payment' : 'Record Supplier Payment'}>
        <div className="space-y-4">
          <FormField label="Supplier" required>
            <Select value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value, purchase_id: '' }))}>
              <option value="">Select supplier…</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </FormField>
          <FormField label="Purchase (optional)">
            <Select value={form.purchase_id} onChange={e => setForm(f => ({ ...f, purchase_id: e.target.value }))}>
              <option value="">No purchase linked</option>
              {filteredPurchases.map(p => <option key={p.id} value={p.id}>{p.id.slice(0, 8)}… — ${Number(p.total_amount).toFixed(2)} ({p.purchase_date})</option>)}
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
