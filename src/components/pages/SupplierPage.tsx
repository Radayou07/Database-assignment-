import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { Supplier } from '../../types';
import { Table } from '../ui/Table';
import { Modal } from '../ui/Modal';
import { FormField, Input, Textarea, Button } from '../ui/FormField';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const empty = (): Omit<Supplier, 'id' | 'created_at'> => ({
  name: '', email: '', phone: '', address: '',
});

export const SupplierPage: React.FC = () => {
  const [data, setData] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState(empty());
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data: rows, error } = await supabase.from('suppliers').select('*').order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    else setData(rows || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(empty()); setModalOpen(true); };
  const openEdit = (item: Supplier) => {
    setEditing(item);
    setForm({ name: item.name, email: item.email, phone: item.phone, address: item.address });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.name || !form.email) return toast.error('Name and email are required');
    setSaving(true);
    if (editing) {
      const { error } = await supabase.from('suppliers').update(form).eq('id', editing.id);
      if (error) toast.error(error.message);
      else { toast.success('Supplier updated'); setModalOpen(false); fetch(); }
    } else {
      const { error } = await supabase.from('suppliers').insert(form);
      if (error) toast.error(error.message);
      else { toast.success('Supplier created'); setModalOpen(false); fetch(); }
    }
    setSaving(false);
  };

  const remove = async (item: Supplier) => {
    if (!confirm(`Delete supplier "${item.name}"?`)) return;
    const { error } = await supabase.from('suppliers').delete().eq('id', item.id);
    if (error) toast.error(error.message);
    else { toast.success('Deleted'); fetch(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Suppliers</h1>
          <p className="text-gray-400 text-sm mt-1">Manage your supplier relationships</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> New Supplier</Button>
      </div>

      <Table
        loading={loading}
        data={data}
        onEdit={openEdit}
        onDelete={remove}
        emptyMessage="No suppliers yet."
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'phone', label: 'Phone', render: s => s.phone || '—' },
          { key: 'address', label: 'Address', render: s => <span className="text-gray-400 text-xs">{s.address?.slice(0, 60) || '—'}</span> },
          { key: 'created_at', label: 'Added', render: s => new Date(s.created_at).toLocaleDateString() },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Supplier' : 'New Supplier'}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Name" required>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Acme Corp" />
            </FormField>
            <FormField label="Email" required>
              <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="contact@acme.com" />
            </FormField>
          </div>
          <FormField label="Phone">
            <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+1 555 000 0000" />
          </FormField>
          <FormField label="Address">
            <Textarea value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Full address…" />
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
