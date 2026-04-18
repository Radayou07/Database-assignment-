import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { Product } from '../../types';
import { Table } from '../ui/Table';
import { Modal } from '../ui/Modal';
import { FormField, Input, Textarea, Button } from '../ui/FormField';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = ['Electronics', 'Clothing', 'Food & Beverage', 'Furniture', 'Tools', 'Raw Materials', 'Pharmaceuticals', 'Other'];

const empty = (): Omit<Product, 'id' | 'created_at'> => ({
  name: '', sku: '', description: '', category: 'Other', unit_price: 0,
});

export const ProductPage: React.FC = () => {
  const [data, setData] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(empty());
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data: rows, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    else setData(rows || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(empty()); setModalOpen(true); };
  const openEdit = (item: Product) => {
    setEditing(item);
    setForm({ name: item.name, sku: item.sku, description: item.description, category: item.category, unit_price: item.unit_price });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.name || !form.sku) return toast.error('Name and SKU are required');
    setSaving(true);
    if (editing) {
      const { error } = await supabase.from('products').update(form).eq('id', editing.id);
      if (error) toast.error(error.message);
      else { toast.success('Product updated'); setModalOpen(false); fetch(); }
    } else {
      const { error } = await supabase.from('products').insert(form);
      if (error) toast.error(error.message);
      else { toast.success('Product created'); setModalOpen(false); fetch(); }
    }
    setSaving(false);
  };

  const remove = async (item: Product) => {
    if (!confirm(`Delete product "${item.name}"?`)) return;
    const { error } = await supabase.from('products').delete().eq('id', item.id);
    if (error) toast.error(error.message);
    else { toast.success('Deleted'); fetch(); }
  };

  const filtered = data.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Products</h1>
          <p className="text-gray-400 text-sm mt-1">Manage your product catalog</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> New Product</Button>
      </div>

      <Input
        placeholder="Search by name, SKU, or category…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="max-w-xs"
      />

      <Table
        loading={loading}
        data={filtered}
        onEdit={openEdit}
        onDelete={remove}
        emptyMessage="No products found."
        columns={[
          { key: 'sku', label: 'SKU', render: p => <span className="font-mono text-xs bg-gray-800 px-2 py-0.5 rounded">{p.sku}</span> },
          { key: 'name', label: 'Name' },
          { key: 'category', label: 'Category', render: p => (
            <span className="px-2 py-0.5 text-xs rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">{p.category}</span>
          )},
          { key: 'unit_price', label: 'Unit Price', render: p => `$${Number(p.unit_price).toFixed(2)}` },
          { key: 'description', label: 'Description', render: p => <span className="text-gray-400 text-xs">{p.description?.slice(0, 50) || '—'}</span> },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Product' : 'New Product'}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Name" required>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Widget Pro" />
            </FormField>
            <FormField label="SKU" required>
              <Input value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} placeholder="WGT-001" />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Category">
              <select
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="Unit Price ($)">
              <Input type="number" min={0} step={0.01} value={form.unit_price} onChange={e => setForm(f => ({ ...f, unit_price: Number(e.target.value) }))} />
            </FormField>
          </div>
          <FormField label="Description">
            <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Product description…" />
          </FormField>
          <div className="flex gap-3 pt-2">
            <Button onClick={save} loading={saving} className="flex-1">{editing ? 'Save Changes' : 'Create'}</Button>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
