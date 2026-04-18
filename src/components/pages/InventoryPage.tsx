import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { Inventory, Product, Warehouse } from '../../types';
import { Table } from '../ui/Table';
import { Modal } from '../ui/Modal';
import { FormField, Input, Button, Select } from '../ui/FormField';
import { Plus, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const empty = (): Omit<Inventory, 'id' | 'updated_at'> => ({
  product_id: '', warehouse_id: '', quantity: 0, min_stock_level: 10,
});

export const InventoryPage: React.FC = () => {
  const [data, setData] = useState<Inventory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Inventory | null>(null);
  const [form, setForm] = useState(empty());
  const [saving, setSaving] = useState(false);
  const [filterWarehouse, setFilterWarehouse] = useState('');

  const fetch = useCallback(async () => {
    setLoading(true);
    const [invRes, prodRes, whRes] = await Promise.all([
      supabase.from('inventory').select('*, products(*), warehouses(*)').order('updated_at', { ascending: false }),
      supabase.from('products').select('*').order('name'),
      supabase.from('warehouses').select('*').order('name'),
    ]);
    if (invRes.error) toast.error(invRes.error.message);
    else setData(invRes.data || []);
    setProducts(prodRes.data || []);
    setWarehouses(whRes.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(empty()); setModalOpen(true); };
  const openEdit = (item: Inventory) => {
    setEditing(item);
    setForm({ product_id: item.product_id, warehouse_id: item.warehouse_id, quantity: item.quantity, min_stock_level: item.min_stock_level });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.product_id || !form.warehouse_id) return toast.error('Product and Warehouse are required');
    setSaving(true);
    if (editing) {
      const { error } = await supabase.from('inventory').update(form).eq('id', editing.id);
      if (error) toast.error(error.message);
      else { toast.success('Inventory updated'); setModalOpen(false); fetch(); }
    } else {
      const { error } = await supabase.from('inventory').insert(form);
      if (error) toast.error(error.message);
      else { toast.success('Inventory record created'); setModalOpen(false); fetch(); }
    }
    setSaving(false);
  };

  const remove = async (item: Inventory) => {
    if (!confirm('Delete this inventory record?')) return;
    const { error } = await supabase.from('inventory').delete().eq('id', item.id);
    if (error) toast.error(error.message);
    else { toast.success('Deleted'); fetch(); }
  };

  const filtered = filterWarehouse
    ? data.filter(i => i.warehouse_id === filterWarehouse)
    : data;

  const lowStockCount = data.filter(i => i.quantity <= i.min_stock_level).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Inventory</h1>
          <p className="text-gray-400 text-sm mt-1">Track stock levels across warehouses</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Add Record</Button>
      </div>

      {lowStockCount > 0 && (
        <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
          <AlertTriangle size={18} className="text-red-400 shrink-0" />
          <p className="text-sm text-red-300">
            <span className="font-semibold">{lowStockCount} item{lowStockCount > 1 ? 's' : ''}</span> {lowStockCount > 1 ? 'are' : 'is'} at or below minimum stock level.
          </p>
        </div>
      )}

      <div className="flex gap-3">
        <Select value={filterWarehouse} onChange={e => setFilterWarehouse(e.target.value)} className="max-w-xs">
          <option value="">All Warehouses</option>
          {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </Select>
      </div>

      <Table
        loading={loading}
        data={filtered}
        onEdit={openEdit}
        onDelete={remove}
        emptyMessage="No inventory records found."
        columns={[
          { key: 'product', label: 'Product', render: i => i.products?.name || '—' },
          { key: 'sku', label: 'SKU', render: i => <span className="font-mono text-xs bg-gray-800 px-2 py-0.5 rounded">{i.products?.sku || '—'}</span> },
          { key: 'warehouse', label: 'Warehouse', render: i => i.warehouses?.name || '—' },
          { key: 'quantity', label: 'Quantity', render: i => (
            <span className={`font-semibold ${i.quantity <= i.min_stock_level ? 'text-red-400' : 'text-green-400'}`}>
              {i.quantity}
            </span>
          )},
          { key: 'min_stock_level', label: 'Min Level' },
          { key: 'status', label: 'Status', render: i => (
            i.quantity <= i.min_stock_level
              ? <span className="px-2 py-0.5 text-xs rounded-full bg-red-500/10 text-red-400 border border-red-500/20 flex items-center gap-1 w-fit"><AlertTriangle size={10} />Low Stock</span>
              : <span className="px-2 py-0.5 text-xs rounded-full bg-green-500/10 text-green-400 border border-green-500/20">OK</span>
          )},
          { key: 'updated_at', label: 'Updated', render: i => new Date(i.updated_at).toLocaleDateString() },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Inventory' : 'Add Inventory Record'}>
        <div className="space-y-4">
          <FormField label="Product" required>
            <Select value={form.product_id} onChange={e => setForm(f => ({ ...f, product_id: e.target.value }))}>
              <option value="">Select product…</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
            </Select>
          </FormField>
          <FormField label="Warehouse" required>
            <Select value={form.warehouse_id} onChange={e => setForm(f => ({ ...f, warehouse_id: e.target.value }))}>
              <option value="">Select warehouse…</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Quantity">
              <Input type="number" min={0} value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: Number(e.target.value) }))} />
            </FormField>
            <FormField label="Min Stock Level">
              <Input type="number" min={0} value={form.min_stock_level} onChange={e => setForm(f => ({ ...f, min_stock_level: Number(e.target.value) }))} />
            </FormField>
          </div>
          <div className="flex gap-3 pt-2">
            <Button onClick={save} loading={saving} className="flex-1">{editing ? 'Save Changes' : 'Create'}</Button>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
