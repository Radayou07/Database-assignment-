import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { Purchase, Supplier, Employee, Product } from '../../types';
import { Table } from '../ui/Table';
import { Modal } from '../ui/Modal';
import { FormField, Input, Button, Select } from '../ui/FormField';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface LineItem { product_id: string; quantity: number; unit_price: number; }

const STATUS_OPTS = ['pending', 'approved', 'received', 'cancelled'];
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  approved: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  received: 'bg-green-500/10 text-green-400 border-green-500/30',
  cancelled: 'bg-red-500/10 text-red-400 border-red-500/30',
};

export const PurchasePage: React.FC = () => {
  const [data, setData] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Purchase | null>(null);
  const [form, setForm] = useState({ supplier_id: '', employee_id: '', status: 'pending', purchase_date: new Date().toISOString().slice(0, 10) });
  const [lines, setLines] = useState<LineItem[]>([{ product_id: '', quantity: 1, unit_price: 0 }]);
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    const [purRes, supRes, empRes, prodRes] = await Promise.all([
      supabase.from('purchases').select('*, suppliers(name), employees(name)').order('created_at', { ascending: false }),
      supabase.from('suppliers').select('*').order('name'),
      supabase.from('employees').select('*').order('name'),
      supabase.from('products').select('*').order('name'),
    ]);
    if (purRes.error) toast.error(purRes.error.message);
    else setData(purRes.data || []);
    setSuppliers(supRes.data || []);
    setEmployees(empRes.data || []);
    setProducts(prodRes.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => {
    setEditing(null);
    setForm({ supplier_id: '', employee_id: '', status: 'pending', purchase_date: new Date().toISOString().slice(0, 10) });
    setLines([{ product_id: '', quantity: 1, unit_price: 0 }]);
    setModalOpen(true);
  };

  const openEdit = (item: Purchase) => {
    setEditing(item);
    setForm({ supplier_id: item.supplier_id, employee_id: item.employee_id, status: item.status, purchase_date: item.purchase_date });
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
    if (!form.supplier_id || !form.employee_id) return toast.error('Supplier and Employee are required');
    if (lines.some(l => !l.product_id)) return toast.error('All line items must have a product');
    setSaving(true);

    if (editing) {
      const { error } = await supabase.from('purchases').update({ ...form, total_amount: total }).eq('id', editing.id);
      if (error) { toast.error(error.message); setSaving(false); return; }
      toast.success('Purchase updated');
    } else {
      const { data: newPurchase, error } = await supabase.from('purchases').insert({ ...form, total_amount: total }).select().single();
      if (error || !newPurchase) { toast.error(error?.message || 'Failed'); setSaving(false); return; }
      const details = lines.map(l => ({ purchase_id: newPurchase.id, ...l }));
      const { error: detErr } = await supabase.from('purchase_details').insert(details);
      if (detErr) toast.error(detErr.message);
      else toast.success('Purchase created');
    }

    setSaving(false);
    setModalOpen(false);
    fetch();
  };

  const remove = async (item: Purchase) => {
    if (!confirm('Delete this purchase?')) return;
    const { error } = await supabase.from('purchases').delete().eq('id', item.id);
    if (error) toast.error(error.message);
    else { toast.success('Deleted'); fetch(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Purchases</h1>
          <p className="text-gray-400 text-sm mt-1">Manage supplier purchase orders</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> New Purchase</Button>
      </div>

      <Table
        loading={loading}
        data={data}
        onEdit={openEdit}
        onDelete={remove}
        emptyMessage="No purchases yet."
        columns={[
          { key: 'id', label: 'Purchase ID', render: p => <span className="font-mono text-xs text-gray-400">{p.id.slice(0, 8)}…</span> },
          { key: 'supplier', label: 'Supplier', render: p => (p.suppliers as unknown as {name: string})?.name || '—' },
          { key: 'employee', label: 'Approved By', render: p => (p.employees as unknown as {name: string})?.name || '—' },
          { key: 'status', label: 'Status', render: p => (
            <span className={`px-2 py-0.5 text-xs rounded-full border ${STATUS_COLORS[p.status] || ''}`}>{p.status}</span>
          )},
          { key: 'total_amount', label: 'Total', render: p => `$${Number(p.total_amount).toFixed(2)}` },
          { key: 'purchase_date', label: 'Date' },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Purchase' : 'New Purchase'} size="lg">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Supplier" required>
              <Select value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))}>
                <option value="">Select supplier…</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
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
            <FormField label="Purchase Date">
              <Input type="date" value={form.purchase_date} onChange={e => setForm(f => ({ ...f, purchase_date: e.target.value }))} />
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
            <Button onClick={save} loading={saving} className="flex-1">{editing ? 'Save Changes' : 'Create Purchase'}</Button>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
