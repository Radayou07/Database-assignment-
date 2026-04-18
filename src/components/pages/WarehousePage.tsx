import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { Warehouse } from '../../types';
import { Table } from '../ui/Table';
import { Modal } from '../ui/Modal';
import { FormField, Input, Button } from '../ui/FormField';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const empty = (): Omit<Warehouse, 'id' | 'created_at'> => ({
  name: '', location: '', capacity: 0,
});

export const WarehousePage: React.FC = () => {
  const [data, setData] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [form, setForm] = useState(empty());
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data: rows, error } = await supabase.from('warehouses').select('*').order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    else setData(rows || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(empty()); setModalOpen(true); };
  const openEdit = (item: Warehouse) => { setEditing(item); setForm({ name: item.name, location: item.location, capacity: item.capacity }); setModalOpen(true); };

  const save = async () => {
    if (!form.name || !form.location) return toast.error('Name and location are required');
    setSaving(true);
    if (editing) {
      const { error } = await supabase.from('warehouses').update(form).eq('id', editing.id);
      if (error) toast.error(error.message);
      else { toast.success('Warehouse updated'); setModalOpen(false); fetch(); }
    } else {
      const { error } = await supabase.from('warehouses').insert(form);
      if (error) toast.error(error.message);
      else { toast.success('Warehouse created'); setModalOpen(false); fetch(); }
    }
    setSaving(false);
  };

  const remove = async (item: Warehouse) => {
    if (!confirm(`Delete warehouse "${item.name}"?`)) return;
    const { error } = await supabase.from('warehouses').delete().eq('id', item.id);
    if (error) toast.error(error.message);
    else { toast.success('Deleted'); fetch(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Warehouses</h1>
          <p className="text-gray-400 text-sm mt-1">Manage your storage locations</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> New Warehouse</Button>
      </div>

      <Table
        loading={loading}
        data={data}
        onEdit={openEdit}
        onDelete={remove}
        emptyMessage="No warehouses yet. Create one!"
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'location', label: 'Location' },
          { key: 'capacity', label: 'Capacity', render: (w) => w.capacity.toLocaleString() },
          { key: 'created_at', label: 'Created', render: (w) => new Date(w.created_at).toLocaleDateString() },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Warehouse' : 'New Warehouse'}>
        <div className="space-y-4">
          <FormField label="Name" required>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Main Warehouse" />
          </FormField>
          <FormField label="Location" required>
            <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="123 Storage Ave, City" />
          </FormField>
          <FormField label="Capacity (units)">
            <Input type="number" value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: Number(e.target.value) }))} min={0} />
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
